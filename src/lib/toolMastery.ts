import { db } from "./db";

/** Per-tool mastery % derived from completed Tool Mission / Tool Arena runs. */
export async function getToolMastery(userId: number): Promise<Record<string, number>> {
  const subs = await db.submission.findMany({
    where: { userId, activity: { in: ["toolmissions", "toolarena"] } },
  });
  const uses: Record<string, number> = {};
  for (const s of subs) {
    try {
      const a = JSON.parse(s.answers);
      const names: string[] = a?.tools ?? (a?.tool ? [a.tool] : []);
      for (const n of names) uses[n] = (uses[n] ?? 0) + 1;
    } catch {
      // rows without tool metadata
    }
  }
  const mastery: Record<string, number> = {};
  for (const [name, count] of Object.entries(uses)) mastery[name] = Math.min(100, count * 25);
  return mastery;
}

/** Count of distinct tools used in Activities 12-13 (Tool Specialist badge). */
export async function distinctToolsUsed(userId: number): Promise<number> {
  return Object.keys(await getToolMastery(userId)).length;
}
