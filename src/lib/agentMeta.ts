// Display metadata for the 7 agents on the /ai-agents control panel.
// Each entry mirrors the OWNERSHIP map and DAG order in the SuperMind.

export type AgentMeta = {
  key: "assessment" | "roadmap" | "mentor" | "badge" | "analytics" | "passport" | "news";
  name: string;
  emoji: string;
  owns: string;
  tier: "fast" | "smart";
  step: number;
  description: string;
};

export const AGENTS: AgentMeta[] = [
  {
    key: "assessment",
    name: "Assessment Agent",
    emoji: "📝",
    owns: "assessment.{lastScore, percentage, result, weakAreas}",
    tier: "smart",
    step: 1,
    description: "Generates the personalised daily MCQ from today's topic and the learner's weak areas, scores submitted answers, and exposes weak areas downstream.",
  },
  {
    key: "roadmap",
    name: "Roadmap Agent",
    emoji: "🗺️",
    owns: "progress.route, roadmap.{mutations, currentRoute}",
    tier: "fast",
    step: 2,
    description: "Reads the score, decides tomorrow's route (accelerated ≥85, normal 70-84, remedial <70, skip on a 3-day mastery streak), and phrases a short reason.",
  },
  {
    key: "mentor",
    name: "Mentor Agent — Aria",
    emoji: "🤖",
    owns: "mentor.{dailyBriefing, pendingHint, assessmentTips, weeklyMilestone}",
    tier: "smart",
    step: 3,
    description: "Aria's voice — daily briefing, hints, explain/motivate/route guidance, weekly milestone, and the assessment coach. VARC-personalised, bilingual EN/ES.",
  },
  {
    key: "badge",
    name: "Badge Agent",
    emoji: "🏅",
    owns: "badges.{earned, locked}",
    tier: "fast",
    step: 4,
    description: "Evaluates the 9 badge criteria deterministically; Claude only writes the personalised award message. Idempotent — earned badges never re-award.",
  },
  {
    key: "analytics",
    name: "Analytics Agent",
    emoji: "📊",
    owns: "analytics.{routeHistory, kpis}",
    tier: "fast",
    step: 4,
    description: "Pure SQL aggregation of scores, weekly averages, time-on-task, and route history. Claude optionally writes a one-paragraph weekly narrative.",
  },
  {
    key: "passport",
    name: "Passport Agent",
    emoji: "🛂",
    owns: "passport.{skills, credentials}",
    tier: "fast",
    step: 5,
    description: "Recomputes per-domain mastery (ML, NLP, Vision, Tools, Ethics) from real submissions and issues the Career Passport's D5Art credential on completion.",
  },
  {
    key: "news",
    name: "News & Intel Agent",
    emoji: "📰",
    owns: "news.{todayItem, toolOfDay}",
    tier: "fast",
    step: 6,
    description: "Surfaces one real-world AI headline and the tool of the day. Runs on its own daily clock, outside the chain.",
  },
];
