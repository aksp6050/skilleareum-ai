// Roadmap Agent endpoint — threshold routing. With no scorePct in the body,
// the agent reads the latest assessment score from the SuperMind bridge.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { runRoadmapAgent } from "@/lib/agents/roadmap";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const score = body?.scorePct != null ? Number(body.scorePct) : undefined;

  try {
    const result = await runRoadmapAgent(userId, score);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "roadmap error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
