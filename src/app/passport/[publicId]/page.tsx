// Public, read-only Career Passport view (the "Share my passport" URL).
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getToolMastery } from "@/lib/toolMastery";
import { PassportView } from "@/components/passport/PassportView";

export default async function PublicPassportPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const profile = await db.learnerProfile.findUnique({
    where: { publicId },
    include: { user: true },
  });
  if (!profile) notFound();

  const [badges, earned, tools, mastery] = await Promise.all([
    db.badge.findMany(),
    db.earnedBadge.findMany({ where: { userId: profile.userId } }),
    db.tool.findMany({ orderBy: { id: "asc" } }),
    getToolMastery(profile.userId),
  ]);
  const earnedMap = new Map(earned.map((e) => [e.badgeId, e]));

  let archetype: { en: string; es: string } | null = null;
  try {
    archetype = profile.archetype ? JSON.parse(profile.archetype) : null;
  } catch {
    archetype = profile.archetype ? { en: profile.archetype, es: profile.archetype } : null;
  }

  return (
    <main className="min-h-screen px-4 py-8">
      <PassportView
        readOnly
        name={profile.user.name}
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
    </main>
  );
}
