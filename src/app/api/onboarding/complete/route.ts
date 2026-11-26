import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";
import { computeArchetype, dominantKey, type CspKey, type VarkKey } from "@/lib/onboarding";

const Schema = z.object({
  vark: z.record(z.string(), z.number()),
  csp: z.record(z.string(), z.number()),
  scorePct: z.number().min(0).max(100),
});

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const { vark, csp, scorePct } = parsed.data;
  const varkDominant = dominantKey<VarkKey>(vark);
  const cspDominant = dominantKey<CspKey>(csp);
  const archetype = computeArchetype(varkDominant, cspDominant, scorePct);
  const programType = scorePct < 50 ? "apprentice" : "genesis";

  await db.learnerProfile.update({
    where: { userId },
    data: {
      varc: varkDominant,
      csp: JSON.stringify(csp),
      aiKnowledgeScore: Math.round(scorePct),
      archetype: JSON.stringify(archetype),
      programType,
      currentDay: 1,
      currentWeek: 1,
      route: "normal",
      streak: 0,
      xp: 0,
    },
  });

  return NextResponse.json({ ok: true, archetype, programType });
}
