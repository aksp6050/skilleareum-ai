import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";

export async function POST() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ ok: false }, { status: 401 });
  await db.learnerProfile.update({ where: { userId }, data: { tourCompleted: true } });
  return NextResponse.json({ ok: true });
}
