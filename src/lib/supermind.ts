// The SuperMind bridge — persistent shared memory between the 7 agents.
//
// Every agent PUBLISHES its output to its own section after it runs, and READS
// other agents' sections to get its inputs. Example: the Assessment Agent
// publishes the latest score to "assessment"; the Roadmap Agent reads that
// score FROM the bridge (not from a function argument) and publishes the new
// route to "roadmap"; the Mentor reads everything for full learner context.
//
// Backed by the SuperMindState table so the state survives restarts and is
// inspectable. The /api/supermind orchestrator and the background heartbeat
// keep the sections fresh.
import { db } from "./db";

export type SuperMindSection =
  | "assessment"
  | "roadmap"
  | "mentor"
  | "badge"
  | "analytics"
  | "news"
  | "passport";

export const SUPERMIND_SECTIONS: SuperMindSection[] = [
  "assessment",
  "roadmap",
  "mentor",
  "badge",
  "analytics",
  "news",
  "passport",
];

/** An agent publishes its latest output to its section of the bridge. */
export async function smPublish(
  userId: number,
  section: SuperMindSection,
  data: Record<string, unknown>,
  updatedBy: string = section
): Promise<void> {
  const payload = JSON.stringify({ ...data, _publishedAt: new Date().toISOString() });
  await db.superMindState
    .upsert({
      where: { userId_section: { userId, section } },
      create: { userId, section, data: payload, updatedBy },
      update: { data: payload, updatedBy },
    })
    .catch(() => {}); // bridge writes are never fatal to the calling agent
}

/** An agent reads another agent's section from the bridge. */
export async function smRead<T = Record<string, unknown>>(
  userId: number,
  section: SuperMindSection
): Promise<T | null> {
  const row = await db.superMindState.findUnique({
    where: { userId_section: { userId, section } },
  });
  if (!row) return null;
  try {
    return JSON.parse(row.data) as T;
  } catch {
    return null;
  }
}

/** Full bridge snapshot — what the SuperMind currently knows about a learner. */
export async function smSnapshot(userId: number): Promise<Record<string, unknown>> {
  const rows = await db.superMindState.findMany({ where: { userId } });
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      out[r.section] = JSON.parse(r.data);
    } catch {
      out[r.section] = null;
    }
  }
  return out;
}
