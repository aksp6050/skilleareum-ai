// Dynamic Roadmap Agent — owns the "roadmap" section of the SuperMind bridge.
//
// GETS its input from the SuperMind: the latest assessment score published by
// the Assessment Agent. Deterministic threshold routing; Claude then writes
// the adjusted-plan narrative (reason + focus areas) via the shared API key.
//   > 80   → accelerated (fast lane)
//   60-80  → normal (continue as planned)
//   < 60   → remedial (slow-learner path: gentler pace + reinforcement)
//   3 days in a row > 80 → skip (mastery confirmed)
// GIVES its output back to the SuperMind so the Mentor, Analytics and
// Passport agents see the new route.
import { db } from "@/lib/db";
import { getScoreHistory } from "@/lib/progress";
import { callClaude, parseJsonResponse } from "@/lib/anthropic";
import { loadLearnerState } from "@/lib/learnerState";
import { smRead, smPublish } from "@/lib/supermind";

export type RoadmapResult = {
  route: string;
  type: string;
  reason: string;
  focusAreas: string[];
  mutationDay: number;
  __source?: string;
};

/**
 * `scorePctOverride` is only for diagnostic ticks. In the real flow the agent
 * reads the score the Assessment Agent published to the SuperMind bridge.
 */
export async function runRoadmapAgent(userId: number, scorePctOverride?: number): Promise<RoadmapResult> {
  const profile = (await db.learnerProfile.findUnique({ where: { userId } }))!;
  const user = (await db.user.findUnique({ where: { id: userId } }))!;
  const es = user.lang === "es";

  // GET from the SuperMind: the score the Assessment Agent just published.
  const fromBridge = await smRead<{ percentage: number; weakAreas: string[] }>(userId, "assessment");
  const scorePct = scorePctOverride ?? fromBridge?.percentage ?? 80;
  const weakAreas = fromBridge?.weakAreas ?? [];

  const history = await getScoreHistory(userId);
  const lastThree = history.slice(-3);
  const mastery = lastThree.length >= 3 && lastThree.every((h) => h.pct > 80);

  let route: string;
  let type: string;
  if (scorePct > 80) {
    route = "accelerated";
    type = mastery ? "skip" : "accelerated";
  } else if (scorePct >= 60) {
    route = "normal";
    type = "normal";
  } else {
    route = "remedial";
    type = "remedial";
  }

  // Deterministic fallback reasons (bilingual)
  const fallback: Record<string, string> = {
    accelerated: es
      ? "Más de 80: mañana avanzas por la vía rápida con conceptos adelantados."
      : "Scored above 80 — tomorrow moves to the fast lane with advanced concepts pre-loaded.",
    normal: es
      ? "Avance sólido: tu camino continúa según lo planeado."
      : "Solid progress — your roadmap continues as planned.",
    remedial: es
      ? "Por debajo de 60: mañana cambias a un ritmo más pausado para reforzar las bases."
      : "Scored below 60 — switching to the slow-learner path with a gentler pace and extra reinforcement.",
    skip: es
      ? "Dominio confirmado tres días seguidos: puedes saltar contenido ya dominado."
      : "Mastery confirmed three days running — you can skip content you already own.",
  };

  let reason = fallback[type];
  let focusAreas: string[] = weakAreas;
  let source: string = "mock";
  try {
    const state = await loadLearnerState(userId);
    const r = await callClaude({
      agent: "roadmap",
      mockKey: "roadmap",
      tier: "fast",
      userId,
      system: `You are the Skilleareum.AI Dynamic Roadmap Agent. The learner's route for tomorrow was just computed as "${type}" from their latest assessment (read from the SuperMind). Adjust the roadmap narrative: write a ONE-sentence friendly reason for this route, plus 1-3 short focus areas for the coming days (use the weak areas if any; for an accelerated route suggest stretch topics). Write in ${es ? "Spanish" : "English"} without revealing raw scores. Return ONLY valid JSON: {"reason": "...", "focusAreas": ["...", "..."]}`,
      user: {
        learner: state.learner,
        route: type,
        band: scorePct > 80 ? "high" : scorePct >= 60 ? "middle" : "low",
        weakAreas,
        currentDay: profile.currentDay,
      },
      maxTokens: 250,
      json: true,
    });
    source = r.source;
    const parsed = parseJsonResponse<{ reason?: string; focusAreas?: string[] }>(r.text);
    if (parsed.reason) reason = parsed.reason;
    if (Array.isArray(parsed.focusAreas) && parsed.focusAreas.length) focusAreas = parsed.focusAreas;
  } catch {
    // deterministic reason stands
  }

  const mutationDay = Math.min(profile.currentDay + 1, 37);
  await db.routeMutation.create({
    data: { userId, dayNumber: mutationDay, type, reason },
  });
  await db.learnerProfile.update({ where: { userId }, data: { route } });

  // GIVE to the SuperMind: the adjusted roadmap for the other agents to read.
  await smPublish(userId, "roadmap", {
    route,
    type,
    reason,
    focusAreas,
    mutationDay,
    basedOnScore: scorePct,
  });

  return { route, type, reason, focusAreas, mutationDay, __source: source };
}
