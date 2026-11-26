// SuperMind Orchestrator — the central bridge between the 7 agents. Takes an
// event, decides which agents run in what order, and moves information BETWEEN
// agents through the persistent SuperMindState bridge: each agent publishes
// its output to its section, the next agent reads what it needs from there.
// The background heartbeat (pinged by the cockpit shell) keeps the bridge
// fresh even when the learner is just browsing.
// Agents are called by direct import (faster than internal fetch).
import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { loadLearnerState } from "@/lib/learnerState";
import { scoreAssessment, type GeneratedQuestion } from "@/lib/agents/assessment";
import { runRoadmapAgent } from "@/lib/agents/roadmap";
import { runBadgeAgent } from "@/lib/agents/badge";
import { mentorAction } from "@/lib/agents/mentor";
import { runNewsAgent } from "@/lib/agents/news";
import { runAnalyticsAgent } from "@/lib/agents/analytics";
import { runPassportAgent } from "@/lib/agents/passport";
import { getScoreHistory } from "@/lib/progress";
import { weekOfDay, todayStr } from "@/lib/utils";
import { smRead } from "@/lib/supermind";

async function log(userId: number, event: string, agents: string[], detail = "") {
  await db.superMindLog
    .create({ data: { userId, event, agents: JSON.stringify(agents), detail } })
    .catch(() => {});
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const event = String(body?.event ?? "");
  const payload = body?.payload ?? {};
  const messages: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let result: any = null;

  try {
    switch (event) {
      case "heartbeat": {
        // Background tick from the cockpit shell. The steady-state beat must be
        // CHEAP — two indexed reads and out — because it shares one SQLite
        // writer with every page render. Real work happens only on the
        // once-a-day "stale" path: regenerate the news digest and mentor
        // briefing (Claude), and run the deterministic sweep (badge/analytics/
        // passport) alongside them. Day-to-day freshness otherwise comes from
        // the assessment-submit flow and the per-page agent nudges.
        const today = todayStr();
        const [newsSection, mentorSection] = await Promise.all([
          smRead<{ date: string }>(userId, "news"),
          smRead<{ date: string }>(userId, "mentor"),
        ]);
        const newsStale = newsSection?.date !== today;
        const mentorStale = mentorSection?.date !== today;

        if (!newsStale && !mentorStale) {
          // Nothing to do today — return immediately, no writes, no contention.
          return NextResponse.json({ ok: true, refreshed: [] });
        }

        const refreshed: string[] = [];
        const jobs: Promise<unknown>[] = [];
        if (newsStale) {
          jobs.push(runNewsAgent(userId));
          refreshed.push("news");
        }
        if (mentorStale) {
          jobs.push(mentorAction(userId, "daily-briefing", {}));
          refreshed.push("mentor");
        }
        // The daily-stale path is also a natural moment to sweep the cheap,
        // deterministic agents once.
        jobs.push(runBadgeAgent(userId), runAnalyticsAgent(userId, false), runPassportAgent(userId, "sync"));
        refreshed.push("badge", "analytics", "passport");

        await Promise.allSettled(jobs);
        await log(userId, event, refreshed);
        return NextResponse.json({ ok: true, refreshed });
      }

      case "day_launched": {
        const [briefing, news] = await Promise.allSettled([
          mentorAction(userId, "daily-briefing", {}),
          runNewsAgent(userId),
        ]);
        const state = await loadLearnerState(userId);
        if (briefing.status === "fulfilled") state.mentor.dailyBriefing = briefing.value.message;
        if (news.status === "fulfilled") {
          state.news.todayItem = news.value;
          state.news.toolOfDay = { name: news.value.toolName, description: news.value.toolDescription };
        }
        await log(userId, event, ["mentor", "news"]);
        return NextResponse.json({ state, messages });
      }

      case "assessment_submitted": {
        const questions = payload?.questions as GeneratedQuestion[] | undefined;
        const answers = payload?.answers as number[] | undefined;
        if (!questions?.length || !answers) {
          return NextResponse.json({ error: "missing questions/answers" }, { status: 400 });
        }

        // 1. Assessment Agent: scores and PUBLISHES the result to the SuperMind.
        result = await scoreAssessment(userId, questions, answers);

        // 2. Dynamic Roadmap Agent: READS the score from the SuperMind bridge
        //    (no score is passed here — the bridge is the hand-off) and
        //    re-routes: >80 accelerated · 60-80 continue · <60 slow learner.
        const roadmap = await runRoadmapAgent(userId);
        messages.push(roadmap.reason);

        // Advance the journey (skip jumps an extra day)
        const profile = (await db.learnerProfile.findUnique({ where: { userId } }))!;
        const prevWeek = weekOfDay(profile.currentDay);
        const stride = roadmap.type === "skip" ? 2 : 1;
        const nextDay = Math.min(profile.currentDay + stride, 37);
        const finished = profile.currentDay >= 37;
        await db.learnerProfile.update({
          where: { userId },
          data: { currentDay: nextDay, currentWeek: weekOfDay(nextDay) },
        });

        // 3. Mentor Agent: briefing for tomorrow (non-fatal if it fails)
        try {
          const briefing = await mentorAction(userId, "daily-briefing", {});
          result.routeNote = briefing.routeNote ?? roadmap.reason;
        } catch {
          result.routeNote = roadmap.reason;
        }

        // 4. Badge Agent + Analytics Agent in parallel
        const [badges] = await Promise.all([
          runBadgeAgent(userId),
          runAnalyticsAgent(userId, false),
        ]);
        for (const b of badges.newBadges) {
          messages.push(`🏅 ${b.icon} ${b.name} +${b.xp} XP${b.message ? " — " + b.message : ""}`);
        }

        // 5. Passport Agent: sync skills
        await runPassportAgent(userId, finished ? "programme_completed" : "sync");

        // Week closed? Fire the weekly milestone.
        if (weekOfDay(nextDay) !== prevWeek && !finished) {
          try {
            const history = await getScoreHistory(userId);
            const weekScores = history.filter((h) => weekOfDay(h.day) === prevWeek).map((h) => h.pct);
            const milestone = await mentorAction(userId, "weekly-milestone", {
              weekNumber: prevWeek,
              weekScores,
            });
            if (milestone?.summary) messages.push(milestone.summary);
          } catch {
            // milestone narration is optional
          }
        }

        await log(userId, event, ["assessment", "roadmap", "mentor", "badge", "analytics", "passport"], `pct=${result.percentage} route=${roadmap.type}`);
        const state = await loadLearnerState(userId);
        return NextResponse.json({ state, result: { ...result, route: roadmap.type, routeNote: result.routeNote }, messages });
      }

      case "activity_completed": {
        const badges = await runBadgeAgent(userId);
        for (const b of badges.newBadges) messages.push(`🏅 ${b.icon} ${b.name} +${b.xp} XP`);
        await log(userId, event, ["badge"]);
        return NextResponse.json({ state: await loadLearnerState(userId), messages });
      }

      case "hint_requested": {
        const hint = await mentorAction(userId, "hint", payload);
        await log(userId, event, ["mentor"]);
        return NextResponse.json({ state: await loadLearnerState(userId), result: hint, messages });
      }

      case "week_closed": {
        const history = await getScoreHistory(userId);
        const profile = (await db.learnerProfile.findUnique({ where: { userId } }))!;
        const week = payload?.weekNumber ?? weekOfDay(profile.currentDay);
        const weekScores = history.filter((h) => weekOfDay(h.day) === week).map((h) => h.pct);
        const [milestone, analytics] = await Promise.all([
          mentorAction(userId, "weekly-milestone", { weekNumber: week, weekScores }),
          runAnalyticsAgent(userId, true),
        ]);
        await runPassportAgent(userId, "sync");
        await log(userId, event, ["mentor", "analytics", "passport"]);
        return NextResponse.json({ state: await loadLearnerState(userId), result: { milestone, analytics }, messages });
      }

      case "programme_completed": {
        const passport = await runPassportAgent(userId, "programme_completed");
        await log(userId, event, ["passport"]);
        return NextResponse.json({ state: await loadLearnerState(userId), result: passport, messages });
      }

      default:
        return NextResponse.json({ error: `unknown event: ${event}` }, { status: 400 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "supermind error";
    await log(userId, event, [], `error: ${msg}`);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
