import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { ACTIVITY_BY_KEY, ACTIVITIES } from "@/lib/activities";
import { getDayProgress } from "@/lib/progress";
import { todayStr } from "@/lib/utils";
import { evaluateBadges } from "@/lib/badges";

const Schema = z.object({
  activity: z.string(),
  correctCount: z.number().int().min(0),
  total: z.number().int().min(0),
  durationSec: z.number().min(0).optional(),
  tool: z.string().optional(),
  tools: z.array(z.string()).optional(),
  answers: z.unknown().optional(),
});

// Trait nudged by each activity type — keeps the personality bars alive.
const TRAIT_FOR: Record<string, string> = {
  insightvault: "curiosity",
  rapidfire: "adaptability",
  conceptmatch: "analytical",
  symboldecode: "analytical",
  toolarena: "creativity",
  toolmissions: "creativity",
  memorygrid: "persistence",
  wordforge: "persistence",
};

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const { activity, correctCount, total, durationSec, tool, tools } = parsed.data;
  const def = ACTIVITY_BY_KEY[activity];
  if (!def) return NextResponse.json({ error: "unknown activity" }, { status: 400 });

  const profile = await db.learnerProfile.findUnique({ where: { userId } });
  if (!profile) return NextResponse.json({ error: "no profile" }, { status: 400 });
  const day = profile.currentDay;

  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 100;
  const passed = def.passPct === 0 || percentage >= def.passPct;

  const before = await getDayProgress(userId, day);
  const alreadyPassed = before.done[activity]?.passed === true;
  const xpAwarded = passed && !alreadyPassed ? def.xp : 0;

  await db.submission.create({
    data: {
      userId,
      day,
      activity,
      answers: JSON.stringify({ durationSec, tool, tools, answers: parsed.data.answers ?? null }),
      correctCount,
      total,
      percentage,
      result: passed ? "Passed" : "Failed",
      xpAwarded,
    },
  });

  // XP + trait nudge
  const traits = JSON.parse(profile.traits || "{}");
  const traitKey = TRAIT_FOR[activity];
  if (traitKey && passed) {
    traits[traitKey] = Math.min(100, Math.round(((traits[traitKey] ?? 50) * 9 + percentage) / 10));
  }

  // Streak: increments when all 13 are done for the day (once per calendar day).
  const after = await getDayProgress(userId, day);
  let streak = profile.streak;
  let lastStreakDate = profile.lastStreakDate;
  const today = todayStr();
  if (after.allDone && lastStreakDate !== today) {
    streak += 1;
    lastStreakDate = today;
  }

  await db.learnerProfile.update({
    where: { userId },
    data: {
      xp: profile.xp + xpAwarded,
      traits: JSON.stringify(traits),
      streak,
      lastStreakDate,
    },
  });

  // Badge check (rule evaluation; personalized messages come from the Badge Agent)
  const newBadges = await evaluateBadges(userId);

  return NextResponse.json({
    passed,
    percentage,
    xpAwarded,
    allDone: after.allDone,
    doneCount: after.doneCount,
    newBadges,
  });
}
