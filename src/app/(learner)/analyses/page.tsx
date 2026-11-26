// "Analyses" — weekly performance, daily history, time-on-task, route changes.
// Background: the Analytics Agent runs silently to refresh KPIs and (in live
// mode) the one-sentence weekly narrative.
import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { getScoreHistory } from "@/lib/progress";
import { weekOfDay } from "@/lib/utils";
import { ACTIVITIES } from "@/lib/activities";
import { runAnalyticsAgent } from "@/lib/agents/analytics";
import { AnalysesView } from "@/components/cockpit/AnalysesView";

export default async function AnalysesPage() {
  const { userId } = await requireLearner();

  // Background: refresh the Analytics slice (with summary) — never blocking.
  const agentResult = await runAnalyticsAgent(userId, true).catch(() => null);

  const [history, subs, mutations] = await Promise.all([
    getScoreHistory(userId),
    db.submission.findMany({ where: { userId } }),
    db.routeMutation.findMany({ where: { userId }, orderBy: { dayNumber: "asc" } }),
  ]);

  const daily = history.slice(-14).map((h) => ({ day: h.day, pct: h.pct }));

  const weekly = [1, 2, 3, 4, 5].map((w) => {
    const ws = history.filter((h) => weekOfDay(h.day) === w);
    return { week: w, pct: ws.length ? Math.round(ws.reduce((s, h) => s + h.pct, 0) / ws.length) : 0 };
  });

  const timeByActivity = ACTIVITIES.map((a) => {
    const rows = subs.filter((s) => s.activity === a.key);
    let total = 0;
    let n = 0;
    for (const r of rows) {
      try {
        const d = JSON.parse(r.answers)?.durationSec;
        if (typeof d === "number") {
          total += d;
          n++;
        }
      } catch {
        // older rows without duration metadata
      }
    }
    return { key: a.key, avgSec: n ? Math.round(total / n) : 0 };
  }).filter((x) => x.avgSec > 0);

  return (
    <AnalysesView
      summary={agentResult?.summary ?? null}
      kpis={agentResult?.kpis ?? null}
      daily={daily}
      weekly={weekly}
      timeByActivity={timeByActivity}
      routeHistory={mutations.map((m) => ({ day: m.dayNumber, type: m.type, reason: m.reason }))}
    />
  );
}
