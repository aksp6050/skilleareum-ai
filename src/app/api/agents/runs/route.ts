// Recent AgentRun rows for the current learner, grouped by agent so the
// control panel can show "last call for each of the 7 agents" at a glance.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";

const SEVEN_AGENTS = ["assessment", "roadmap", "mentor", "badge", "analytics", "passport", "news"];

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const latestPerAgent: Record<string, unknown> = {};
  for (const agent of SEVEN_AGENTS) {
    const row = await db.agentRun.findFirst({
      where: { userId, agent },
      orderBy: { createdAt: "desc" },
    });
    latestPerAgent[agent] = row;
  }

  const recent = await db.agentRun.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const today = new Date().toISOString().slice(0, 10);
  const cost = await db.costLog.aggregate({
    where: { date: today },
    _sum: { estCostUsd: true, inputTokens: true, outputTokens: true },
  });

  return NextResponse.json({
    mode: process.env.AI_MOCK_MODE === "true" ? "mock" : "live",
    latestPerAgent,
    recent,
    todayCostUsd: cost._sum.estCostUsd ?? 0,
    todayInputTokens: cost._sum.inputTokens ?? 0,
    todayOutputTokens: cost._sum.outputTokens ?? 0,
  });
}
