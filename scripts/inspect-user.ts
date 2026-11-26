// Dev utility: inspect a user's XP, badges, and submissions.
// Usage: npx tsx scripts/inspect-user.ts <email>
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const email = process.argv[2] ?? "test1@example.com";
  const u = await db.user.findUnique({
    where: { email },
    include: { profile: true, earnedBadges: { include: { badge: true } } },
  });
  if (!u) {
    console.log("no such user");
    return;
  }
  console.log("xp:", u.profile?.xp, "streak:", u.profile?.streak, "day:", u.profile?.currentDay, "route:", u.profile?.route);
  console.log("badges:", u.earnedBadges.map((b) => `${b.badgeId}+${b.badge.xp}`).join(", ") || "none");
  const subs = await db.submission.findMany({ where: { userId: u.id } });
  console.log("submission xp sum:", subs.reduce((s, x) => s + x.xpAwarded, 0));
  console.log("skills:", u.profile?.skills);
}

main().finally(() => db.$disconnect());
