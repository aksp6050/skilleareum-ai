// Server-side guard for (learner) pages: returns the userId + profile, or
// redirects to / (no session) or /onboarding/step-1 (incomplete profile).
// Use this in every learner page so a stale cookie can't cause a Prisma crash.
import { redirect } from "next/navigation";
import { currentUserId } from "@/auth";
import { db } from "./db";

export async function requireLearner() {
  const userId = await currentUserId();
  if (!userId) redirect("/");

  const user = await db.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) redirect("/");
  if (!user.profile) redirect("/onboarding/step-1");
  if (!user.profile.varc || !user.profile.archetype) redirect("/onboarding/step-1");

  return { userId, user, profile: user.profile };
}
