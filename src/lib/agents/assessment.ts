// Assessment Agent — owns the "assessment" section of the SuperMind bridge.
//
// The AI Assessment pulls exactly 10 questions from the real, curated MCQ bank
// imported from web_skilleareum_export.xlsx (the AssessmentBank table),
// drawing from the learner's CURRENT WEEK so the score fairly drives the
// accelerate / continue / slow-learner routing. After scoring, the result is
// PUBLISHED TO THE SUPERMIND — the Roadmap Agent reads it from there, never
// directly from this module. No Claude call is made for question authoring —
// these are the authored questions.
import { db } from "@/lib/db";
import { loadLearnerState } from "@/lib/learnerState";
import { shuffle, daysOfWeek, weekOfDay } from "@/lib/utils";
import { VALIDATION_KEY } from "@/lib/activities";
import { smPublish } from "@/lib/supermind";

export type GeneratedQuestion = { question: string; options: string[]; correct: number; area: string };

const QUESTION_COUNT = 10;

type BankRow = {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  day: number;
};

function toQuestion(r: BankRow): GeneratedQuestion {
  const opts = shuffle([
    { text: r.optionA, correct: r.correctOption === "A" },
    { text: r.optionB, correct: r.correctOption === "B" },
    { text: r.optionC, correct: r.correctOption === "C" },
    { text: r.optionD, correct: r.correctOption === "D" },
  ]);
  return {
    question: r.question,
    options: opts.map((o) => o.text),
    correct: opts.findIndex((o) => o.correct),
    area: `AI · Day ${r.day}`,
  };
}

/**
 * Select up to `count` distinct questions for the learner's current week,
 * broadening the pool when a bucket is thin:
 *   1. current week's days + lang + programType
 *   2. current week's days + lang, either programType
 *   3. everything learned so far (day 1..currentDay) + lang
 *   4. last resort: anything in this language
 */
async function selectFromBank(day: number, lang: string, programType: string, count: number): Promise<BankRow[]> {
  const weekDays = daysOfWeek(weekOfDay(day));
  const seen = new Set<string>();
  const picked: BankRow[] = [];

  const add = (rows: BankRow[]) => {
    for (const r of shuffle(rows)) {
      if (picked.length >= count) break;
      if (seen.has(r.question)) continue;
      seen.add(r.question);
      picked.push(r);
    }
  };

  // 1. current week's exact bucket
  add(await db.assessmentBank.findMany({ where: { day: { in: weekDays }, language: lang, programType } }));
  // 2. current week + lang, any program type
  if (picked.length < count) {
    add(await db.assessmentBank.findMany({ where: { day: { in: weekDays }, language: lang } }));
  }
  // 3. review pool: everything learned so far
  if (picked.length < count) {
    add(await db.assessmentBank.findMany({ where: { day: { lte: day }, language: lang } }));
  }
  // 4. last resort: anything in this language (covers days the export lacks, e.g. 32-37)
  if (picked.length < count) {
    add(await db.assessmentBank.findMany({ where: { language: lang } }));
  }

  return picked.slice(0, count);
}

export async function generateAssessment(
  userId: number
): Promise<{ topic: string; difficulty: string; questions: GeneratedQuestion[]; __source: string }> {
  const state = await loadLearnerState(userId);
  const day = state.progress.currentDay;
  const lang = state.learner.lang;
  const programType = state.learner.programType;

  const content = await db.dailyContent.findFirst({ where: { day, language: lang } });
  const topic = content?.title ?? `Week ${weekOfDay(day)}`;

  const rows = await selectFromBank(day, lang, programType, QUESTION_COUNT);
  const questions = rows.map(toQuestion);

  return {
    topic,
    difficulty: "curated",
    questions,
    __source: questions.length ? "excel" : "empty",
  };
}

export async function scoreAssessment(
  userId: number,
  questions: GeneratedQuestion[],
  answers: number[]
): Promise<{ correctCount: number; total: number; percentage: number; result: string; weakAreas: string[] }> {
  const total = questions.length;
  let correctCount = 0;
  const missedAreas: string[] = [];
  questions.forEach((q, i) => {
    if (answers[i] === q.correct) correctCount++;
    else if (q.area) missedAreas.push(q.area);
  });
  const percentage = total ? Math.round((correctCount / total) * 100) : 0;
  // 60 is the "continue" bar in the routing bands (>80 accel / 60-80 normal / <60 slow learner)
  const result = percentage >= 60 ? "Passed" : "Failed";
  const weakAreas = [...new Set(missedAreas)].slice(0, 3);

  const profile = (await db.learnerProfile.findUnique({ where: { userId } }))!;

  await db.submission.create({
    data: {
      userId,
      day: profile.currentDay,
      activity: VALIDATION_KEY,
      answers: JSON.stringify({ answers }),
      correctCount,
      total,
      percentage,
      result,
      xpAwarded: result === "Passed" ? 100 : 0,
    },
  });

  await db.learnerProfile.update({
    where: { userId },
    data: {
      weakAreas: JSON.stringify(weakAreas),
      xp: { increment: result === "Passed" ? 100 : 0 },
    },
  });

  // Give the score to the SuperMind — the Roadmap Agent (and everyone else)
  // reads it from the bridge, not from this function's return value.
  await smPublish(userId, "assessment", {
    day: profile.currentDay,
    week: weekOfDay(profile.currentDay),
    correctCount,
    total,
    percentage,
    result,
    weakAreas,
  });

  return { correctCount, total, percentage, result, weakAreas };
}
