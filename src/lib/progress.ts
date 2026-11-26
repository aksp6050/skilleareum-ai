// Server-side helpers for day progress and unlock state.
import { db } from "./db";
import { ACTIVITIES, VALIDATION_KEY } from "./activities";

export type DayProgress = {
  day: number;
  /** activity key -> best passed submission (or latest attempt) */
  done: Record<string, { percentage: number; passed: boolean }>;
  doneCount: number;
  allDone: boolean;
  validationDone: boolean;
  validationPct: number | null;
  /** first activity key that is not yet completed (next unlocked) */
  nextKey: string | null;
};

export async function getDayProgress(userId: number, day: number): Promise<DayProgress> {
  const subs = await db.submission.findMany({
    where: { userId, day },
    orderBy: { createdAt: "asc" },
  });

  const done: DayProgress["done"] = {};
  for (const s of subs) {
    if (s.activity === VALIDATION_KEY) continue;
    const passed = s.result === "Passed";
    const prev = done[s.activity];
    if (!prev || (passed && !prev.passed) || s.percentage > prev.percentage) {
      done[s.activity] = { percentage: s.percentage, passed };
    }
  }

  // An activity counts as complete when it has a passing submission.
  const completed = (key: string) => done[key]?.passed === true;
  const doneCount = ACTIVITIES.filter((a) => completed(a.key)).length;
  const allDone = doneCount === ACTIVITIES.length;
  const nextKey = ACTIVITIES.find((a) => !completed(a.key))?.key ?? null;

  const validation = subs.filter((s) => s.activity === VALIDATION_KEY).pop();

  return {
    day,
    done,
    doneCount,
    allDone,
    validationDone: !!validation,
    validationPct: validation?.percentage ?? null,
    nextKey,
  };
}

/** Daily validation scores by day (for analytics + weekly averages). */
export async function getScoreHistory(userId: number): Promise<{ day: number; pct: number }[]> {
  const subs = await db.submission.findMany({
    where: { userId, activity: VALIDATION_KEY },
    orderBy: { day: "asc" },
  });
  const byDay = new Map<number, number>();
  for (const s of subs) byDay.set(s.day, s.percentage);
  return [...byDay.entries()].map(([day, pct]) => ({ day, pct }));
}
