// "My Journey" — today's 13 activities + the days the learner has travelled.
// Visiting silently nudges the Badge Agent so newly-earned badges are picked
// up the moment the user opens the page.
import { requireLearner } from "@/lib/session";
import { getDayProgress, getScoreHistory } from "@/lib/progress";
import { runBadgeAgent } from "@/lib/agents/badge";
import { MyJourneyView } from "@/components/cockpit/MyJourneyView";

export default async function MyJourneyPage() {
  const { userId, profile } = await requireLearner();

  // Background: Badge Agent runs silently. Never blocks the page render.
  runBadgeAgent(userId).catch(() => {});

  const [progress, history] = await Promise.all([
    getDayProgress(userId, profile.currentDay),
    getScoreHistory(userId),
  ]);

  return (
    <MyJourneyView
      day={profile.currentDay}
      doneMap={progress.done}
      doneCount={progress.doneCount}
      allDone={progress.allDone}
      validationDone={progress.validationDone}
      history={history.slice(-7).map((h) => ({ day: h.day, pct: h.pct }))}
    />
  );
}
