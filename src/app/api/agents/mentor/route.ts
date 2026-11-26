// Mentor Agent endpoint — actions: daily-briefing | hint | guidance | chat |
// weekly-milestone | assessment-coach (via ?action= query param).
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { mentorAction } from "@/lib/agents/mentor";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const action = new URL(req.url).searchParams.get("action") ?? "guidance";
  const payload = await req.json().catch(() => ({}));

  try {
    const result = await mentorAction(userId, action, payload);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "mentor error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
