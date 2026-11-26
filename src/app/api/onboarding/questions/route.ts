import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { shuffle } from "@/lib/utils";

// 20 foundational MCQs for onboarding step 3, drawn from days 1-3.
export async function GET(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "es" ? "es" : "en";

  const rows = await db.assessment.findMany({
    where: { day: { lte: 3 }, language: lang },
  });

  // Distinct questions only (the pool repeats across days)
  const seen = new Set<string>();
  const distinct = rows.filter((r) => {
    if (seen.has(r.question)) return false;
    seen.add(r.question);
    return true;
  });

  const questions = shuffle(distinct)
    .slice(0, 20)
    .map((r) => {
      const opts = [
        { text: r.optionA, correct: r.correctOption === "A" },
        { text: r.optionB, correct: r.correctOption === "B" },
        { text: r.optionC, correct: r.correctOption === "C" },
        { text: r.optionD, correct: r.correctOption === "D" },
      ];
      const shuffled = shuffle(opts);
      return {
        q: r.question,
        options: shuffled.map((o) => o.text),
        correct: shuffled.findIndex((o) => o.correct),
      };
    });

  return NextResponse.json({ questions });
}
