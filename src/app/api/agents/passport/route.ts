// Passport Agent endpoint — skill sync + (mocked) D5Art credential issuance.
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { runPassportAgent } from "@/lib/agents/passport";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));

  try {
    const result = await runPassportAgent(userId, body?.event ?? "sync");
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "passport error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
