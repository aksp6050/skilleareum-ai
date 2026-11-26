// News & Intel Agent endpoint — today's AI headline + tool of the day.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { runNewsAgent } from "@/lib/agents/news";

export async function POST() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const result = await runNewsAgent(userId);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "news error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
