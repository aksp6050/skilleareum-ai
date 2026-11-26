// Shared learnerState contract used by all 7 agents and the SuperMind.
// Mirrors section 8.2 of the session doc. The news and mentor sections are
// hydrated from the persistent SuperMind bridge (what those agents last
// published) so every consumer sees the same shared state.
import { db } from "./db";
import { weekOfDay, todayStr } from "./utils";
import { smRead } from "./supermind";

export type LearnerState = {
  learner: {
    userId: number;
    name: string;
    lang: "en" | "es";
    varc: "V" | "A" | "R" | "K";
    programType: "apprentice" | "genesis";
  };
  progress: {
    currentDay: number;
    currentWeek: number;
    route: "accelerated" | "normal" | "remedial";
    streak: number;
    xp: number;
  };
  assessment: {
    lastScore: number;
    percentage: number;
    result: "Passed" | "Failed";
    weakAreas: string[];
  };
  badges: {
    earned: { id: string; xp: number }[];
    locked: { id: string; criterion: string }[];
  };
  roadmap: {
    mutations: Record<string, { type: string; reason: string }>;
    currentRoute: string;
  };
  visit: {
    visitCount: number;
    visitType: string;
    status: "visited" | "not visited";
  };
  news: { todayItem: unknown; toolOfDay: unknown };
  mentor: {
    dailyBriefing: string;
    pendingHint: string | null;
    assessmentTips: string[];
  };
  passport: { skills: Record<string, number>; credentials: unknown[] };
};

export async function loadLearnerState(userId: number): Promise<LearnerState> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user || !user.profile) {
    throw new Error(`No learner profile found for user ${userId}`);
  }
  const p = user.profile;

  const [lastValidation, allBadges, earned, mutations, visits, newsSection, mentorSection] = await Promise.all([
    db.submission.findFirst({
      where: { userId, activity: "validation" },
      orderBy: { createdAt: "desc" },
    }),
    db.badge.findMany(),
    db.earnedBadge.findMany({ where: { userId }, include: { badge: true } }),
    db.routeMutation.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    db.visit.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 1 }),
    smRead<{ date: string; headline: string; items: unknown[]; toolOfDay: unknown }>(userId, "news"),
    smRead<{ date: string; dailyBriefing: string }>(userId, "mentor"),
  ]);

  const earnedIds = new Set(earned.map((e) => e.badgeId));
  const mutationMap: Record<string, { type: string; reason: string }> = {};
  for (const m of mutations) {
    mutationMap[String(m.dayNumber)] = { type: m.type, reason: m.reason };
  }

  return {
    learner: {
      userId: user.id,
      name: user.name,
      lang: (user.lang as "en" | "es") ?? "en",
      varc: (p.varc as "V" | "A" | "R" | "K") ?? "V",
      programType: (p.programType as "apprentice" | "genesis") ?? "apprentice",
    },
    progress: {
      currentDay: p.currentDay,
      currentWeek: weekOfDay(p.currentDay),
      route: (p.route as "accelerated" | "normal" | "remedial") ?? "normal",
      streak: p.streak,
      xp: p.xp,
    },
    assessment: {
      lastScore: lastValidation?.correctCount ?? 0,
      percentage: lastValidation?.percentage ?? 0,
      result: (lastValidation?.result as "Passed" | "Failed") ?? "Passed",
      weakAreas: JSON.parse(p.weakAreas || "[]"),
    },
    badges: {
      earned: earned.map((e) => ({ id: e.badgeId, xp: e.badge.xp })),
      locked: allBadges
        .filter((b) => !earnedIds.has(b.id))
        .map((b) => ({ id: b.id, criterion: b.criterion })),
    },
    roadmap: { mutations: mutationMap, currentRoute: p.route },
    visit: {
      visitCount: visits[0]?.visitCount ?? 0,
      visitType: "daily",
      status: visits.length > 0 ? "visited" : "not visited",
    },
    news: {
      todayItem: newsSection?.date === todayStr() ? { headline: newsSection.headline, items: newsSection.items } : null,
      toolOfDay: newsSection?.date === todayStr() ? newsSection.toolOfDay : null,
    },
    mentor: {
      dailyBriefing: mentorSection?.date === todayStr() ? mentorSection.dailyBriefing : "",
      pendingHint: null,
      assessmentTips: [],
    },
    passport: { skills: JSON.parse(p.skills || "{}"), credentials: [] },
  };
}
