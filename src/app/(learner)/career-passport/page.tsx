import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { getToolMastery } from "@/lib/toolMastery";
import { runPassportAgent } from "@/lib/agents/passport";
import { PassportView } from "@/components/passport/PassportView";

export default async function PassportPage() {
  const { userId, user, profile } = await requireLearner();

  // Background: refresh skills and credentials before rendering. Awaited so
  // skills are current; tolerant of failure (never blocks the page).
  await runPassportAgent(userId, "sync").catch(() => null);

  const [badges, earned, tools, mastery] = await Promise.all([
    db.badge.findMany(),
    db.earnedBadge.findMany({ where: { userId } }),
    db.tool.findMany({ orderBy: { id: "asc" } }),
    getToolMastery(userId),
  ]);

  const earnedMap = new Map(earned.map((e) => [e.badgeId, e]));

  let archetype: { en: string; es: string } | null = null;
  try {
    archetype = profile.archetype ? JSON.parse(profile.archetype) : null;
  } catch {
    archetype = profile.archetype ? { en: profile.archetype, es: profile.archetype } : null;
  }

  return (
    <PassportView
      name={user.name}
      programType={profile.programType}
      archetype={archetype}
      currentDay={profile.currentDay}
      completedAt={profile.completedAt?.toISOString() ?? null}
      passportHash={profile.passportHash}
      publicId={profile.publicId}
      skills={JSON.parse(profile.skills || "{}")}
      badges={badges.map((b) => ({
        id: b.id,
        name: b.name,
        nameEs: b.nameEs,
        icon: b.icon,
        criterion: b.criterion,
        criterionEs: b.criterionEs,
        xp: b.xp,
        earnedAt: earnedMap.get(b.id)?.earnedAt.toISOString() ?? null,
      }))}
      tools={tools.map((t) => ({ name: t.name, category: t.category, mastery: mastery[t.name] ?? 0 }))}
    />
  );
}
