// Assessment Agent endpoint — generate the personalized validation MCQ.
// Scoring happens through the SuperMind (event: assessment_submitted).
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { generateAssessment } from "@/lib/agents/assessment";

export async function POST() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const result = await generateAssessment(userId);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "assessment error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
