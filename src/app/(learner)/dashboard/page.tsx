import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { getDayProgress, getScoreHistory } from "@/lib/progress";
import { weekOfDay } from "@/lib/utils";
import { DashboardView } from "@/components/cockpit/DashboardView";

export default async function DashboardPage(props: {
  searchParams: Promise<{ check?: string }>;
}) {
  const { userId, profile } = await requireLearner();
  const searchParams = await props.searchParams;

  // The agents that surface here (mentor briefing, news, badges) are kept
  // fresh by the SuperMind heartbeat the cockpit shell pings in the background.

  const [progress, history] = await Promise.all([
    getDayProgress(userId, profile.currentDay),
    getScoreHistory(userId),
  ]);

  const scores: Record<number, number> = {};
  for (const h of history) scores[h.day] = h.pct;

  const week = weekOfDay(profile.currentDay);
  const weekScores = history.filter((h) => weekOfDay(h.day) === week);
  const weeklyAvg = weekScores.length
    ? Math.round(weekScores.reduce((s, h) => s + h.pct, 0) / weekScores.length)
    : 0;

  const mutations = await db.routeMutation.findMany({ where: { userId } });
  const mutationMap: Record<string, string> = {};
  for (const m of mutations) mutationMap[String(m.dayNumber)] = m.type;

  return (
    <DashboardView
      currentDay={profile.currentDay}
      doneMap={progress.done}
      doneCount={progress.doneCount}
      allDone={progress.allDone}
      validationDone={progress.validationDone}
      overallPct={Math.round(((profile.currentDay - 1) / 37) * 100)}
      todayPct={Math.round((progress.doneCount / 13) * 100)}
      weeklyAvg={weeklyAvg}
      streak={profile.streak}
      scores={scores}
      mutations={mutationMap}
      autoOpenCheck={searchParams.check === "1"}
    />
  );
}
