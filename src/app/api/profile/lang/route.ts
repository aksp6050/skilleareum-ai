import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ ok: false }, { status: 401 });
  const { lang } = await req.json();
  if (lang !== "en" && lang !== "es") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  await db.user.update({ where: { id: userId }, data: { lang } });
  return NextResponse.json({ ok: true });
}
