// Mentor Agent (Member 4 — Anand). Owns the "mentor" section of the SuperMind
// bridge: dailyBriefing, pendingHint, assessmentTips. Five actions plus free
// chat. Smart tier — this is Aria's voice. For chat, Aria reads the FULL
// SuperMind snapshot so she knows everything about the learner: scores, route,
// badges, weak areas, recent activity, and today's news.
import { db } from "@/lib/db";
import { callClaude, parseJsonResponse } from "@/lib/anthropic";
import { loadLearnerState } from "@/lib/learnerState";
import { smPublish, smSnapshot } from "@/lib/supermind";
import { todayStr } from "@/lib/utils";
import {
  dailyBriefingPrompt, hintPrompt, guidancePrompt, chatPrompt,
  weeklyMilestonePrompt, assessmentCoachPrompt,
} from "./prompts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function mentorAction(userId: number, action: string, payload: any): Promise<any> {
  const state = await loadLearnerState(userId);

  switch (action) {
    case "daily-briefing": {
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-daily-briefing",
        tier: "smart",
        userId,
        system: dailyBriefingPrompt(state),
        user: { learner: state.learner, progress: state.progress, assessment: state.assessment },
        maxTokens: 500,
        json: true,
      });
      const parsed = parseJsonResponse<{ message: string; focusAreas: string[]; routeNote: string }>(r.text);
      // Publish the briefing to the SuperMind — dated, so the background
      // heartbeat knows when it goes stale and the dashboard can read it.
      await smPublish(userId, "mentor", {
        date: todayStr(),
        dailyBriefing: parsed.message,
        focusAreas: parsed.focusAreas,
        routeNote: parsed.routeNote,
      });
      return { message: parsed.message, focusAreas: parsed.focusAreas, routeNote: parsed.routeNote, __source: r.source };
    }

    case "hint": {
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-hint",
        tier: "smart",
        userId,
        system: hintPrompt(state),
        user: {
          learner: state.learner,
          currentActivity: payload?.currentActivity ?? "today's activity",
          activityContext: payload?.activityContext ?? null,
        },
        maxTokens: 250,
      });
      return { hint: r.text, __source: r.source };
    }

    case "guidance": {
      const type = ["explain", "motivate", "route"].includes(payload?.type) ? payload.type : "explain";
      const content = await db.dailyContent.findFirst({
        where: { day: state.progress.currentDay, language: state.learner.lang },
      });
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-guidance",
        tier: "smart",
        userId,
        system: guidancePrompt(state, type),
        user: {
          learner: state.learner,
          progress: state.progress,
          currentConcept: content?.title ?? "",
          context: content?.description ?? "",
        },
        maxTokens: 400,
      });
      return { message: r.text, __source: r.source };
    }

    case "chat": {
      const userMsg = String(payload?.message ?? "").slice(0, 1000);
      if (!userMsg) return { message: "" };
      const [history, superMind, recentActivity] = await Promise.all([
        db.mentorMessage.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        smSnapshot(userId),
        db.submission.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 12,
          select: { day: true, activity: true, percentage: true, result: true },
        }),
      ]);
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-guidance",
        tier: "smart",
        userId,
        system: chatPrompt(state),
        user: {
          history: history.reverse().map((m) => ({ role: m.role, content: m.content })),
          message: userMsg,
          // Everything the SuperMind knows about this learner, so Aria can
          // answer questions about their own journey accurately.
          superMind,
          recentActivity,
          badgesEarned: state.badges.earned.map((b) => b.id),
        },
        maxTokens: 400,
      });
      await db.mentorMessage.createMany({
        data: [
          { userId, role: "user", content: userMsg },
          { userId, role: "mentor", content: r.text },
        ],
      });
      return { message: r.text, __source: r.source };
    }

    case "weekly-milestone": {
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-weekly",
        tier: "smart",
        userId,
        system: weeklyMilestonePrompt(state),
        user: {
          learner: state.learner,
          progress: state.progress,
          weekNumber: payload?.weekNumber ?? state.progress.currentWeek,
          weekScores: payload?.weekScores ?? [],
        },
        maxTokens: 800,
        json: true,
      });
      return { ...parseJsonResponse<Record<string, unknown>>(r.text), __source: r.source };
    }

    case "assessment-coach": {
      const content = await db.dailyContent.findFirst({
        where: { day: state.progress.currentDay, language: state.learner.lang },
      });
      const r = await callClaude({
        agent: "mentor",
        mockKey: "mentor-coach",
        tier: "smart",
        userId,
        system: assessmentCoachPrompt(state),
        user: {
          learner: state.learner,
          dayNumber: state.progress.currentDay,
          topicName: content?.title ?? "",
          previousAccuracy: state.assessment.percentage,
        },
        maxTokens: 500,
        json: true,
      });
      return { ...parseJsonResponse<Record<string, unknown>>(r.text), __source: r.source };
    }

    default:
      throw new Error(`Unknown mentor action: ${action}`);
  }
}
