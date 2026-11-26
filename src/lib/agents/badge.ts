// Badge Agent — owns the "badge" section of the SuperMind bridge. GETS the
// learner's progress from the SuperMind-shared state, evaluates the award
// rules, and GIVES the earned-badge list back to the bridge. Claude (fast
// tier) only writes the award message.
import { db } from "@/lib/db";
import { callClaude } from "@/lib/anthropic";
import { loadLearnerState } from "@/lib/learnerState";
import { evaluateBadges, type NewBadge } from "@/lib/badges";
import { smPublish } from "@/lib/supermind";
import { badgeMessagePrompt } from "./prompts";

export type AwardedBadge = NewBadge & { message: string };

async function publishBadges(userId: number, newAwards: AwardedBadge[]) {
  const earned = await db.earnedBadge.findMany({ where: { userId }, select: { badgeId: true } });
  await smPublish(userId, "badge", {
    earned: earned.map((e) => e.badgeId),
    newAwards: newAwards.map((b) => ({ id: b.id, name: b.name, xp: b.xp })),
  });
}

export async function runBadgeAgent(userId: number): Promise<{ newBadges: AwardedBadge[]; __source: string }> {
  const newBadges = await evaluateBadges(userId);
  if (newBadges.length === 0) {
    await publishBadges(userId, []);
    return { newBadges: [], __source: "deterministic" };
  }

  const state = await loadLearnerState(userId);
  const out: AwardedBadge[] = [];
  let lastSource = "deterministic";
  for (const b of newBadges) {
    const badge = await db.badge.findUnique({ where: { id: b.id } });
    let message = "";
    try {
      const r = await callClaude({
        agent: "badge",
        mockKey: "badge",
        tier: "fast",
        userId,
        system: badgeMessagePrompt(state, b.name, badge?.criterion ?? ""),
        user: { learner: state.learner, badge: b.name },
        maxTokens: 150,
        json: true,
      });
      lastSource = r.source;
      message = r.text;
      try {
        const parsed = JSON.parse(message);
        if (parsed.message) message = parsed.message;
      } catch {
        // plain-text message is fine
      }
    } catch {
      message = "";
    }
    if (message) {
      await db.earnedBadge.updateMany({ where: { userId, badgeId: b.id }, data: { message } });
    }
    out.push({ ...b, message });
  }
  await publishBadges(userId, out);
  return { newBadges: out, __source: lastSource };
}
