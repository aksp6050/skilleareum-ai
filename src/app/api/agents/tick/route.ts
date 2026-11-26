// One full SuperMind tick — runs all 7 agents in DAG order and reports each
// one's source (claude | mock | mock-fallback | mock-budget-cap | deterministic | curated)
// plus a one-line output preview. Drives the /ai-agents control panel.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { loadLearnerState } from "@/lib/learnerState";
import { generateAssessment } from "@/lib/agents/assessment";
import { runRoadmapAgent } from "@/lib/agents/roadmap";
import { runBadgeAgent } from "@/lib/agents/badge";
import { mentorAction } from "@/lib/agents/mentor";
import { runNewsAgent } from "@/lib/agents/news";
import { runAnalyticsAgent } from "@/lib/agents/analytics";
import { runPassportAgent } from "@/lib/agents/passport";

type Step = {
  agent: string;
  step: number;
  source: string;
  latencyMs: number;
  ok: boolean;
  preview: string;
  error?: string;
};

function preview(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.slice(0, 140);
  if (typeof value === "object") return JSON.stringify(value).slice(0, 140);
  return String(value).slice(0, 140);
}

// Agents that don't go through callClaude (deterministic/curated) still need
// to show up in the /ai-agents dashboard. Persist a synthetic AgentRun row.
const SYNTHETIC_AGENTS = new Set(["badge", "passport", "news"]);

async function logSynthetic(userId: number, agent: string, source: string, latencyMs: number, output: string, error?: string) {
  await db.agentRun
    .create({
      data: {
        userId,
        agent,
        mockKey: agent,
        source,
        model: "—",
        tier: "fast",
        latencyMs,
        inputTokens: 0,
        outputTokens: 0,
        estCostUsd: 0,
        inputPreview: "",
        outputPreview: output.slice(0, 500),
        error: error ?? null,
      },
    })
    .catch(() => {});
}

async function runStep<T>(
  userId: number,
  agent: string,
  step: number,
  steps: Step[],
  fn: () => Promise<T>,
  previewFn: (out: T) => { source: string; text: string }
): Promise<T | null> {
  const t0 = Date.now();
  try {
    const out = await fn();
    const p = previewFn(out);
    const latencyMs = Date.now() - t0;
    steps.push({ agent, step, source: p.source, latencyMs, ok: true, preview: preview(p.text) });
    if (SYNTHETIC_AGENTS.has(agent)) await logSynthetic(userId, agent, p.source, latencyMs, p.text);
    return out;
  } catch (err) {
    const latencyMs = Date.now() - t0;
    const msg = err instanceof Error ? err.message : String(err);
    steps.push({ agent, step, source: "error", latencyMs, ok: false, preview: "", error: msg });
    if (SYNTHETIC_AGENTS.has(agent)) await logSynthetic(userId, agent, "error", latencyMs, "", msg);
    return null;
  }
}

export async function POST() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const t0 = Date.now();
  const steps: Step[] = [];

  // 1. Assessment Agent — generate (no submit; tick is informational)
  const gen = await runStep(userId, "assessment", 1, steps,
    () => generateAssessment(userId),
    (out) => ({ source: out.__source, text: `topic="${out.topic}", ${out.questions.length} Qs` })
  );

  // 2. Roadmap Agent — phrase a route reason for the current band
  const learner = await loadLearnerState(userId);
  const bandScore = learner.assessment.percentage || 80; // neutral default
  const roadmap = await runStep(userId, "roadmap", 2, steps,
    () => runRoadmapAgent(userId, bandScore),
    (out) => ({ source: out.__source ?? "mock", text: `${out.route}: ${out.reason}` })
  );

  // 3. Mentor Agent — daily briefing
  const mentor = await runStep(userId, "mentor", 3, steps,
    () => mentorAction(userId, "daily-briefing", {}),
    (out) => ({ source: out.__source ?? "mock", text: out.message })
  );

  // 4. Badge + Analytics in parallel
  const badgeP = runStep(userId, "badge", 4, steps,
    () => runBadgeAgent(userId),
    (out) => ({ source: out.__source, text: out.newBadges.length ? out.newBadges.map((b) => b.name).join(", ") : "no new awards" })
  );
  const analyticsP = runStep(userId, "analytics", 4, steps,
    () => runAnalyticsAgent(userId, true),
    (out) => ({ source: out.__source ?? "deterministic", text: out.summary ?? `daysCompleted=${out.kpis.daysCompleted}, avg=${out.kpis.avgScore}%` })
  );
  await Promise.all([badgeP, analyticsP]);

  // 5. Passport Agent — sync skills (deterministic)
  const passport = await runStep(userId, "passport", 5, steps,
    () => runPassportAgent(userId, "sync"),
    (out) => ({ source: out.__source ?? "deterministic", text: `skills=${Object.entries(out.skills).map(([k, v]) => `${k}:${v}`).join(" ")}` })
  );

  // News — independent of the chain (its own daily clock)
  const news = await runStep(userId, "news", 6, steps,
    () => runNewsAgent(userId),
    (out) => ({ source: out.__source, text: out.headline })
  );

  return NextResponse.json({
    ok: true,
    totalLatencyMs: Date.now() - t0,
    steps,
    mode: process.env.AI_MOCK_MODE === "true" ? "mock" : "live",
    state: await loadLearnerState(userId),
    summary: {
      route: roadmap?.type ?? null,
      briefing: mentor?.message ?? null,
      news: news?.headline ?? null,
      assessment: gen?.questions.length ?? null,
      skills: passport?.skills ?? null,
    },
  });
}

export async function GET() {
  // Convenience: a learner can hit GET /api/agents/tick to see most-recent activity without re-running.
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const recent = await db.agentRun.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ recent });
}
