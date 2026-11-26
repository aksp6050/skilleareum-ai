import { redirect } from "next/navigation";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { getDayProgress, getScoreHistory } from "@/lib/progress";
import { weekOfDay } from "@/lib/utils";
import { CockpitShell } from "@/components/cockpit/CockpitShell";
import type { ShellData } from "@/components/cockpit/types";

function parseArchetype(raw: string | null): { en: string; es: string } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.en) return parsed;
  } catch {
    // legacy plain-string archetype
  }
  return { en: raw, es: raw };
}

// Tolerant parse for JSON columns — a blank/whitespace/corrupt value must
// never crash the whole learner layout (and every page under it).
function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default async function LearnerLayout({ children }: { children: React.ReactNode }) {
  const userId = await currentUserId();
  if (!userId) redirect("/");

  const user = await db.user.findUnique({ where: { id: userId }, include: { profile: true } });
  if (!user?.profile) redirect("/");
  const p = user.profile;
  if (!p.varc || !p.archetype) redirect("/onboarding/step-1");

  const [progress, history, tools, mutations] = await Promise.all([
    getDayProgress(userId, p.currentDay),
    getScoreHistory(userId),
    db.tool.findMany({ orderBy: { id: "asc" } }),
    db.routeMutation.findMany({ where: { userId } }),
  ]);

  const week = weekOfDay(p.currentDay);
  const weekScores = history.filter((h) => weekOfDay(h.day) === week);
  const weeklyAvg = weekScores.length
    ? Math.round(weekScores.reduce((s, h) => s + h.pct, 0) / weekScores.length)
    : 0;

  const mutationMap: Record<string, string> = {};
  for (const m of mutations) mutationMap[String(m.dayNumber)] = m.type;

  const data: ShellData = {
    name: user.name,
    varc: p.varc as ShellData["varc"],
    archetype: parseArchetype(p.archetype),
    programType: p.programType,
    currentDay: p.currentDay,
    currentWeek: week,
    route: p.route as ShellData["route"],
    streak: p.streak,
    xp: p.xp,
    todayScorePct: progress.validationPct,
    doneCount: progress.doneCount,
    overallPct: Math.round(((p.currentDay - 1) / 37) * 100),
    weeklyAvg,
    traits: safeParse(p.traits, {}),
    skills: safeParse(p.skills, {}),
    tourCompleted: p.tourCompleted,
    isDemo: user.isDemo,
    tools: tools.map((t) => ({ name: t.name, category: t.category, url: t.url })),
    mutations: mutationMap,
  };

  return <CockpitShell data={data}>{children}</CockpitShell>;
}
