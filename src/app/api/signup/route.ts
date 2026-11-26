import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const SignupSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  lang: z.enum(["en", "es"]).default("en"),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const { name, email, password, lang } = parsed.data;
  const normalized = email.toLowerCase().trim();

  const existing = await db.user.findUnique({ where: { email: normalized } });
  if (existing) {
    return NextResponse.json({ error: "email_taken" }, { status: 409 });
  }

  const hashed = await bcrypt.hash(password, 10);
  await db.user.create({
    data: {
      name,
      email: normalized,
      password: hashed,
      lang,
      profile: { create: {} },
    },
  });

  return NextResponse.json({ ok: true });
}
