import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { BadgesView } from "@/components/passport/BadgesView";

export default async function BadgesPage() {
  const { userId } = await requireLearner();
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
