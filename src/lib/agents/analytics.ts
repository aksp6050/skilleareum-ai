// Analytics Agent — owns the "analytics" section of the SuperMind bridge.
// GETS score history and route mutations the other agents produced, aggregates
// the KPIs, and GIVES the radar/trend data back to the bridge. Claude (fast)
// only for the optional weekly narrative.
import { db } from "@/lib/db";
import { getScoreHistory } from "@/lib/progress";
import { weekOfDay } from "@/lib/utils";
import { callClaude, parseJsonResponse } from "@/lib/anthropic";
import { loadLearnerState } from "@/lib/learnerState";
import { smPublish } from "@/lib/supermind";
import { analyticsSummaryPrompt } from "./prompts";

export async function runAnalyticsAgent(userId: number, withSummary = false) {
  const [history, mutations] = await Promise.all([
    getScoreHistory(userId),
    db.routeMutation.findMany({ where: { userId }, orderBy: { dayNumber: "asc" } }),
  ]);

  const weeklyTrend = [1, 2, 3, 4, 5].map((w) => {
    const ws = history.filter((h) => weekOfDay(h.day) === w);
    return { week: w, avg: ws.length ? Math.round(ws.reduce((s, h) => s + h.pct, 0) / ws.length) : 0 };
  });

  const kpis = {
    daysCompleted: history.length,
    avgScore: history.length ? Math.round(history.reduce((s, h) => s + h.pct, 0) / history.length) : 0,
    bestScore: history.length ? Math.max(...history.map((h) => h.pct)) : 0,
  };

  let summary: string | undefined;
  let source = "deterministic";
  if (withSummary) {
    try {
      const state = await loadLearnerState(userId);
      const r = await callClaude({
        agent: "analytics",
        mockKey: "analytics",
        tier: "fast",
        userId,
        system: analyticsSummaryPrompt(state),
        user: { weeklyTrend, kpis, dailyHistory: history.slice(-7) },
        maxTokens: 300,
        json: true,
      });
      source = r.source;
      summary = parseJsonResponse<{ summary: string }>(r.text).summary;
    } catch {
      summary = undefined;
    }
  }

  await smPublish(userId, "analytics", { kpis, weeklyTrend, summary: summary ?? null });

  return {
    weeklyTrend,
    dailyHistory: history,
    routeHistory: mutations.map((m) => ({ day: m.dayNumber, type: m.type, reason: m.reason })),
    kpis,
    summary,
    __source: source,
  };
}
