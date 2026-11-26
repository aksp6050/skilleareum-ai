// Skill Badge — all 9 verified-skill badges, earned/locked + criteria.
// Visiting silently invokes the Badge Agent (criteria evaluator + personalised
// award message via Claude) so any just-met criterion appears immediately.
import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { runBadgeAgent } from "@/lib/agents/badge";
import { BadgesView } from "@/components/passport/BadgesView";

export default async function SkillBadgePage() {
  const { userId } = await requireLearner();

  // Background: trigger the Badge Agent; fire-and-forget so it never blocks
  // (or crashes) the render. Newly-earned badges still surface on next load.
  runBadgeAgent(userId).catch(() => null);

  const [badges, earned] = await Promise.all([
    db.badge.findMany(),
    db.earnedBadge.findMany({ where: { userId } }),
  ]);
  const earnedMap = new Map(earned.map((e) => [e.badgeId, e]));

  return (
    <BadgesView
      badges={badges.map((b) => ({
        id: b.id,
        name: b.name,
        nameEs: b.nameEs,
        icon: b.icon,
        criterion: b.criterion,
        criterionEs: b.criterionEs,
        xp: b.xp,
        earnedAt: earnedMap.get(b.id)?.earnedAt.toISOString() ?? null,
        message: earnedMap.get(b.id)?.message ?? "",
      }))}
    />
  );
}
