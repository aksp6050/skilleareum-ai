export type ShellData = {
  name: string;
  varc: "V" | "A" | "R" | "K";
  archetype: { en: string; es: string } | null;
  programType: string;
  currentDay: number;
  currentWeek: number;
  route: "accelerated" | "normal" | "remedial";
  streak: number;
  xp: number;
  todayScorePct: number | null;
  doneCount: number;
  overallPct: number;
  weeklyAvg: number;
  traits: Record<string, number>;
  skills: Record<string, number>;
  tourCompleted: boolean;
  isDemo: boolean;
  tools: { name: string; category: string; url: string }[];
  /** day -> route mutation type, for the 37-day map */
  mutations: Record<string, string>;
};
