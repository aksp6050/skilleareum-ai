// The 13 daily activities in unlock order. Single source of truth for keys,
// XP rewards, pass rules, and i18n keys.
import type { StringKey } from "./i18n";

export type ActivityDef = {
  key: string;
  order: number;
  xp: number;
  nameKey: StringKey;
  whyKey: StringKey;
  emoji: string;
  /** minimum percentage to pass; 0 = completion is enough */
  passPct: number;
};

export const ACTIVITIES: ActivityDef[] = [
  { key: "flashlearn", order: 1, xp: 80, nameKey: "actFlashlearn", whyKey: "whyFlashlearn", emoji: "⚡", passPct: 0 },
  { key: "rapidfire", order: 2, xp: 110, nameKey: "actRapidfire", whyKey: "whyRapidfire", emoji: "🔥", passPct: 80 },
  { key: "wordforge", order: 3, xp: 60, nameKey: "actWordforge", whyKey: "whyWordforge", emoji: "🔤", passPct: 60 },
  { key: "scramble", order: 4, xp: 75, nameKey: "actScramble", whyKey: "whyScramble", emoji: "🌀", passPct: 60 },
  { key: "conceptmatch", order: 5, xp: 85, nameKey: "actConceptmatch", whyKey: "whyConceptmatch", emoji: "🧩", passPct: 0 },
  { key: "memorygrid", order: 6, xp: 90, nameKey: "actMemorygrid", whyKey: "whyMemorygrid", emoji: "🎴", passPct: 0 },
  { key: "insightvault", order: 7, xp: 100, nameKey: "actInsightvault", whyKey: "whyInsightvault", emoji: "💎", passPct: 60 },
  { key: "symboldecode", order: 8, xp: 95, nameKey: "actSymboldecode", whyKey: "whySymboldecode", emoji: "🔣", passPct: 60 },
  { key: "storylens", order: 9, xp: 90, nameKey: "actStorylens", whyKey: "whyStorylens", emoji: "📖", passPct: 0 },
  { key: "toolmissions", order: 10, xp: 120, nameKey: "actToolmissions", whyKey: "whyToolmissions", emoji: "🚀", passPct: 0 },
  { key: "mythbreaker", order: 11, xp: 70, nameKey: "actMythbreaker", whyKey: "whyMythbreaker", emoji: "💥", passPct: 80 },
  { key: "failurefiles", order: 12, xp: 80, nameKey: "actFailurefiles", whyKey: "whyFailurefiles", emoji: "🗂️", passPct: 60 },
  { key: "toolarena", order: 13, xp: 150, nameKey: "actToolarena", whyKey: "whyToolarena", emoji: "⚔️", passPct: 80 },
];

export const ACTIVITY_BY_KEY = Object.fromEntries(ACTIVITIES.map((a) => [a.key, a]));

export const DAILY_XP_TOTAL = ACTIVITIES.reduce((s, a) => s + a.xp, 0);

export const VALIDATION_KEY = "validation";

/** Visual-type activities used by the Visual Master badge. */
export const VISUAL_ACTIVITY_KEYS = ["memorygrid", "symboldecode", "conceptmatch", "storylens"];
