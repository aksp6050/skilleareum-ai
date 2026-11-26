import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { getScoreHistory } from "@/lib/progress";
import { LearningPathView } from "@/components/cockpit/LearningPathView";

// The route shown here was already decided by the Dynamic Roadmap Agent when
// the AI Assessment was submitted (published to the SuperMind bridge and
// recorded as RouteMutation rows) — this page just renders that state.
export default async function LearningPathPage() {
  const { userId, profile } = await requireLearner();

  const history = await getScoreHistory(userId);
  const scores: Record<number, number> = {};
  for (const h of history) scores[h.day] = h.pct;

  const mutations = await db.routeMutation.findMany({ where: { userId } });
  const mutationMap: Record<string, string> = {};
  for (const m of mutations) mutationMap[String(m.dayNumber)] = m.type;

  return <LearningPathView currentDay={profile.currentDay} scores={scores} mutations={mutationMap} />;
}
