// Analytics Agent endpoint — KPI aggregation, optional weekly narrative.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { runAnalyticsAgent } from "@/lib/agents/analytics";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));

  try {
    const result = await runAnalyticsAgent(userId, !!body?.withSummary);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "analytics error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
