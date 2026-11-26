"use client";

import Link from "next/link";
import { useT, LangToggle } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import { Eye, Map, Gamepad2, CalendarDays, Wrench, Award, Bot, GraduationCap, Briefcase, Armchair, Palette } from "lucide-react";

export default function LandingPage() {
  const { t } = useT();

  const howCards = [
    { icon: Eye, title: t("how1Title"), body: t("how1Body") },
    { icon: Map, title: t("how2Title"), body: t("how2Body") },
    { icon: Gamepad2, title: t("how3Title"), body: t("how3Body") },
  ];
  const getCards = [
    { icon: CalendarDays, title: t("get1Title"), body: t("get1Body") },
    { icon: Wrench, title: t("get2Title"), body: t("get2Body") },
    { icon: Award, title: t("get3Title"), body: t("get3Body") },
    { icon: Bot, title: t("get4Title"), body: t("get4Body") },
  ];
  const personas = [
    { icon: GraduationCap, label: t("persona1") },
    { icon: Briefcase, label: t("persona2") },
    { icon: Armchair, label: t("persona3") },
    { icon: Palette, label: t("persona4") },
  ];

  return (
    <main className="min-h-screen">
      {/* Top nav */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4">
        <div className="flex items-center gap-2">
          <Mascot size={40} />
          <span className="text-lg font-bold tracking-wide text-cyan-300">{t("appName")}</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <LangToggle />
          <Link
            href="/signup"
            className="btn rounded-full bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400"
            aria-label={t("signup")}
          >
            {t("signup")}
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-gradient">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center sm:py-24">
          <Mascot size={120} state="talking" />
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">{t("heroTitle")}</h1>
          <p className="max-w-2xl text-lg text-slate-300">{t("heroSub")}</p>
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300">{t("tagline")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="btn rounded-full bg-cyan-500 px-8 py-4 text-lg font-bold text-slate-950 shadow-lg shadow-cyan-500/30 hover:bg-cyan-400"
            >
              {t("startFree")}
            </Link>
            <Link
              href="/demo"
              className="btn rounded-full border border-cyan-600 px-8 py-4 text-lg font-semibold text-cyan-200 hover:bg-cyan-950"
            >
              {t("demoMode")}
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-bold">{t("howItWorks")}</h2>
        <div className="grid gap-8 sm:grid-cols-3">
          {howCards.map((c, i) => (
            <div key={i} className="panel relative p-6 pt-10">
              <div className="absolute -top-7 left-6">
                <Mascot size={56} />
              </div>
              <c.icon className="mb-3 h-8 w-8 text-cyan-400" aria-hidden />
              <h3 className="mb-2 text-xl font-semibold">{c.title}</h3>
              <p className="text-slate-300">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* What you get */}
      <section className="bg-slate-950/50">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-8 text-center text-3xl font-bold">{t("whatYouGet")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {getCards.map((c, i) => (
              <div key={i} className="panel p-6">
                <c.icon className="mb-3 h-8 w-8 text-emerald-400" aria-hidden />
                <h3 className="mb-2 text-lg font-semibold">{c.title}</h3>
                <p className="text-sm text-slate-300">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For everyone */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="mb-3 text-3xl font-bold">{t("forEveryone")}</h2>
        <p className="mb-8 text-lg text-emerald-300">{t("noCode")}</p>
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
          {personas.map((p, i) => (
            <div key={i} className="panel flex flex-col items-center gap-3 p-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-950">
                <p.icon className="h-8 w-8 text-cyan-300" aria-hidden />
              </div>
              <span className="font-semibold">{p.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <span className="text-sm text-slate-400">© {new Date().getFullYear()} Skilleareum.AI</span>
          <div className="flex items-center gap-4">
            <Link href="/signup" className="text-sm text-slate-400 hover:text-white">{t("signup")}</Link>
            <LangToggle />
          </div>
        </div>
      </footer>
    </main>
  );
}
