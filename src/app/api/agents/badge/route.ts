// Badge Agent endpoint — evaluates the 9 criteria and awards new badges.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { runBadgeAgent } from "@/lib/agents/badge";

export async function POST() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const result = await runBadgeAgent(userId);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "badge error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
