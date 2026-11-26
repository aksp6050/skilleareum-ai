// Rule-based evaluation of the 9 badge criteria (architecture doc §4.5).
// Called after every performance update; the Badge Agent adds the
// personalized award message on top.
import { db } from "./db";
import { getScoreHistory, getDayProgress } from "./progress";
import { VISUAL_ACTIVITY_KEYS } from "./activities";
import { distinctToolsUsed } from "./toolMastery";
import { weekOfDay } from "./utils";

export type NewBadge = { id: string; name: string; nameEs: string; icon: string; xp: number };

export async function evaluateBadges(userId: number): Promise<NewBadge[]> {
  const profile = await db.learnerProfile.findUnique({ where: { userId } });
  if (!profile) return [];

  const [earned, history, mutations, todayProgress, allBadges] = await Promise.all([
    db.earnedBadge.findMany({ where: { userId } }),
    getScoreHistory(userId),
    db.routeMutation.findMany({ where: { userId, type: "accelerated" } }),
    getDayProgress(userId, profile.currentDay),
    db.badge.findMany(),
  ]);
  const has = new Set(earned.map((e) => e.badgeId));
  const award: string[] = [];

  // 🔥 7-day / 🏆 14-day streaks
  if (!has.has("streak7") && profile.streak >= 7) award.push("streak7");
  if (!has.has("streak14") && profile.streak >= 14) award.push("streak14");

  // ⚡ Speed Learner: 85%+ three days in a row
  if (!has.has("speed")) {
    let run = 0;
    for (const h of history) {
      run = h.pct >= 85 ? run + 1 : 0;
      if (run >= 3) {
        award.push("speed");
        break;
      }
    }
  }

  // 👁 Visual Master: all visual-type activities done today
  if (!has.has("visual") && VISUAL_ACTIVITY_KEYS.every((k) => todayProgress.done[k]?.passed)) {
    award.push("visual");
  }

  // 🧠 ML Fundamentals: any Week 2 validation at 85%+
  if (!has.has("mlfund") && history.some((h) => weekOfDay(h.day) === 2 && h.pct >= 85)) {
    award.push("mlfund");
  }

  // 🔮 Concept Master: 90%+ on 5 consecutive validations
  if (!has.has("concept")) {
    let run = 0;
    for (const h of history) {
      run = h.pct >= 90 ? run + 1 : 0;
      if (run >= 5) {
        award.push("concept");
        break;
      }
    }
  }

  // 🔷 Deep Learner: Week 3 closed with 80%+ average
  if (!has.has("deep") && profile.currentDay > 21) {
    const w3 = history.filter((h) => weekOfDay(h.day) === 3);
    if (w3.length > 0 && w3.reduce((s, h) => s + h.pct, 0) / w3.length >= 80) award.push("deep");
  }

  // 🛠 Tool Specialist: 10 different tools used in Activities 12-13
  if (!has.has("toolspec") && (await distinctToolsUsed(userId)) >= 10) award.push("toolspec");

  // 🚀 Fast Track: Accelerated Mode 3x within one week
  if (!has.has("fasttrack")) {
    const byWeek: Record<number, number> = {};
    for (const m of mutations) {
      const w = weekOfDay(m.dayNumber);
      byWeek[w] = (byWeek[w] ?? 0) + 1;
      if (byWeek[w] >= 3) {
        award.push("fasttrack");
        break;
      }
    }
  }

  if (award.length === 0) return [];

  const catalog = new Map(allBadges.map((b) => [b.id, b]));
  const newBadges: NewBadge[] = [];
  let bonusXp = 0;
  for (const id of award) {
    const badge = catalog.get(id);
    if (!badge) continue;
    await db.earnedBadge.create({ data: { userId, badgeId: id } }).catch(() => null);
    newBadges.push({ id, name: badge.name, nameEs: badge.nameEs, icon: badge.icon, xp: badge.xp });
    bonusXp += badge.xp;
  }
  if (bonusXp > 0) {
    await db.learnerProfile.update({
      where: { userId },
      data: { xp: { increment: bonusXp } },
    });
  }
  return newBadges;
}
