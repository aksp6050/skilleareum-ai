// Passport Agent — owns the "passport" section of the SuperMind bridge.
// GETS the learner's submissions/score history (fed by the other agents'
// work), recomputes domain mastery, and GIVES the skill profile back to the
// bridge. On programme completion issues a (mocked) D5Art credential hash.
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getScoreHistory } from "@/lib/progress";
import { weekOfDay } from "@/lib/utils";
import { smPublish } from "@/lib/supermind";

const DOMAIN_ACTIVITIES: Record<string, string[]> = {
  nlp: ["wordforge", "scramble", "conceptmatch", "storylens"],
  vision: ["symboldecode", "memorygrid"],
  tools: ["toolmissions", "toolarena"],
  ethics: ["mythbreaker", "failurefiles"],
};

export async function syncPassportSkills(userId: number): Promise<Record<string, number>> {
  const [subs, history] = await Promise.all([
    db.submission.findMany({ where: { userId } }),
    getScoreHistory(userId),
  ]);

  const skills: Record<string, number> = { ml: 0, nlp: 0, vision: 0, tools: 0, ethics: 0 };

  // ML domain tracks validation performance from Week 2 onward (fallback: all)
  const mlScores = history.filter((h) => weekOfDay(h.day) >= 2);
  const mlBase = mlScores.length ? mlScores : history;
  if (mlBase.length) skills.ml = Math.round(mlBase.reduce((s, h) => s + h.pct, 0) / mlBase.length);

  for (const [domain, keys] of Object.entries(DOMAIN_ACTIVITIES)) {
    const rows = subs.filter((s) => keys.includes(s.activity) && s.result === "Passed");
    if (rows.length) {
      skills[domain] = Math.round(rows.reduce((s, r) => s + r.percentage, 0) / rows.length);
    }
  }

  const profile = (await db.learnerProfile.findUnique({ where: { userId } }))!;
  const update: { skills: string; publicId?: string } = { skills: JSON.stringify(skills) };
  if (!profile.publicId) {
    update.publicId = randomBytes(6).toString("hex");
  }
  await db.learnerProfile.update({ where: { userId }, data: update });

  return skills;
}

export async function issueCredential(userId: number): Promise<{ passportHash: string }> {
  const passportHash = "0x" + randomBytes(32).toString("hex");
  await db.learnerProfile.update({
    where: { userId },
    data: { passportHash, completedAt: new Date() },
  });
  return { passportHash };
}

export async function runPassportAgent(userId: number, event: string) {
  const skills = await syncPassportSkills(userId);
  let passportHash: string | undefined;
  if (event === "programme_completed") {
    passportHash = (await issueCredential(userId)).passportHash;
  }
  const earned = await db.earnedBadge.findMany({ where: { userId }, include: { badge: true } });
  const credentials = earned.map((e) => ({ id: e.badgeId, name: e.badge.name, earnedAt: e.earnedAt }));

  await smPublish(userId, "passport", {
    skills,
    credentialCount: credentials.length,
    ...(passportHash ? { passportHash } : {}),
  });

  return {
    skills,
    credentials,
    passportHash,
    __source: "deterministic",
  };
}
