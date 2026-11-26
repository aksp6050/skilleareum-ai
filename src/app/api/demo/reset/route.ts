// Resets the demo learner (Juan Ramirez) to his canonical state so the demo
// never goes stale. Called by the /demo page before auto-login.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const DEMO_EMAIL = "juan@demo.skilleareum.ai";
const DEMO_PASSWORD = "demo-learner";

export async function POST() {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await db.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, password, name: "Juan Ramirez", lang: "en", isDemo: true },
  });

  const profileData = {
    varc: "V",
    csp: JSON.stringify({ analytical: 78, intuitive: 62, exploratory: 70, sequential: 55 }),
    aiKnowledgeScore: 72,
    archetype: JSON.stringify({ en: "Visual-Analytical Explorer", es: "Explorador Visual-Analítico" }),
    programType: "genesis",
    currentDay: 22,
    currentWeek: 4,
    route: "accelerated",
    streak: 14,
    xp: 1840,
    weakAreas: JSON.stringify(["agentic architecture", "multi-agent coordination"]),
    traits: JSON.stringify({ curiosity: 82, persistence: 75, analytical: 78, creativity: 64, adaptability: 71 }),
    skills: JSON.stringify({ ml: 68, nlp: 55, vision: 61, tools: 72, ethics: 49 }),
    tourCompleted: true,
    publicId: "demo-juan",
  };

  // publicId is globally unique. A stale demo identity (e.g. left over from a
  // previous demo email/branding) can still hold "demo-juan", which would make
  // the create-branch of the upsert below fail with P2002. Release it from any
  // other profile first so this reset is always self-healing.
  await db.learnerProfile.updateMany({
    where: { publicId: "demo-juan", userId: { not: user.id } },
    data: { publicId: null },
  });

  await db.learnerProfile.upsert({
    where: { userId: user.id },
    update: profileData,
    create: { userId: user.id, ...profileData },
  });

  // Reset today's activity so the demo can always be played
  await db.submission.deleteMany({ where: { userId: user.id, day: 22 } });

  // Clear the SuperMind bridge so stale agent state never leaks across resets
  await db.superMindState.deleteMany({ where: { userId: user.id } });

  for (const badgeId of ["streak7", "speed", "visual", "mlfund"]) {
    await db.earnedBadge
      .upsert({
        where: { userId_badgeId: { userId: user.id, badgeId } },
        update: {},
        create: { userId: user.id, badgeId, seen: true },
      })
      .catch(() => null);
  }

  return NextResponse.json({ ok: true, email: DEMO_EMAIL });
}
