"use client";

// The flying-cockpit dashboard shell: left nav, top HUD, center content,
// right intelligence panel (drawer on mobile), and the first-visit tour.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Map, Wrench, Compass,
  BarChart3, Bot, Award, Menu, X, Flame, Zap, LogOut, Medal, Newspaper,
} from "lucide-react";
import { useT, LangToggle } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import { RightPanel } from "./RightPanel";
import { Tour } from "./Tour";
import type { ShellData } from "./types";
import type { StringKey } from "@/lib/i18n";

const NAV: { href: string; key: StringKey; icon: typeof LayoutDashboard }[] = [
  { href: "/dashboard", key: "navDashboard", icon: LayoutDashboard },
  { href: "/learning-path", key: "navLearningPath", icon: Map },
  { href: "/ai-tools", key: "navAiTools", icon: Wrench },
  { href: "/my-journey", key: "navMyJourney", icon: Compass },
  { href: "/ai-mentor", key: "navMentor", icon: Bot },
  { href: "/skill-badge", key: "navSkillBadge", icon: Medal },
  { href: "/ai-news", key: "navAiNews", icon: Newspaper },
  { href: "/analyses", key: "navAnalyses", icon: BarChart3 },
  { href: "/career-passport", key: "navPassport", icon: Award },
];

function MiniMap({ data }: { data: ShellData }) {
  return (
    <div className="grid grid-cols-10 gap-1 px-1" aria-hidden>
      {Array.from({ length: 37 }, (_, i) => i + 1).map((d) => (
        <span
          key={d}
          className={`h-2 w-2 rounded-full ${
            d < data.currentDay ? "bg-emerald-500" : d === data.currentDay ? "bg-cyan-400" : "bg-slate-700"
          }`}
        />
      ))}
    </div>
  );
}

export function CockpitShell({ data, children }: { data: ShellData; children: React.ReactNode }) {
  const { t, lang } = useT();
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [showTour, setShowTour] = useState(!data.tourCompleted && pathname === "/dashboard");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    setOffline(!navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // SuperMind heartbeat — keeps the agent bridge running in the background
  // while the learner browses. Throttled across mounts/reloads via a shared
  // timestamp so navigating between pages can't spam it; the server beat is a
  // no-op unless a section is stale for today.
  useEffect(() => {
    const MIN_GAP_MS = 4 * 60 * 1000;
    const beat = () => {
      if (!navigator.onLine) return;
      const last = Number(localStorage.getItem("sm-last-beat") || 0);
      if (Date.now() - last < MIN_GAP_MS) return;
      localStorage.setItem("sm-last-beat", String(Date.now()));
      fetch("/api/supermind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "heartbeat" }),
      }).catch(() => {});
    };
    beat();
    const id = setInterval(beat, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  function finishTour() {
    setShowTour(false);
    fetch("/api/profile/tour", { method: "POST" }).catch(() => {});
  }

  const navItems = (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setNavOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`btn flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active ? "bg-cyan-950 text-cyan-300" : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {offline && (
        <div className="fixed inset-x-0 top-0 z-[70] bg-amber-600 px-4 py-1.5 text-center text-sm font-semibold text-slate-950" role="status">
          {t("offlineBanner")}
        </div>
      )}
      {/* Left sidebar — desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 border-r border-slate-800 p-4 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-2" aria-label={t("appName")}>
          <Mascot size={40} />
          <span className="font-bold text-cyan-300">{t("appName")}</span>
        </Link>
        {navItems}
        <div className="mt-auto space-y-2">
          <p className="px-1 text-xs text-slate-500">
            {t("hudDay", { n: data.currentDay })}
          </p>
          <MiniMap data={data} />
        </div>
      </aside>

      {/* Mobile nav drawer */}
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setNavOpen(false)} aria-hidden />
          <div className="absolute left-0 top-0 h-full w-72 space-y-4 border-r border-slate-800 bg-[var(--background)] p-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300">{t("appName")}</span>
              <button onClick={() => setNavOpen(false)} aria-label={t("close")} className="compact p-2 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            {navItems}
            <MiniMap data={data} />
          </div>
        </div>
      )}

      {/* Center column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top HUD */}
        <header className="sticky top-0 z-40 border-b border-slate-800 bg-[var(--background)]/95 backdrop-blur">
          <div className="flex items-center gap-2 overflow-x-auto px-3 py-2.5 sm:px-4">
            <button
              onClick={() => setNavOpen(true)}
              aria-label="Menu"
              className="compact rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
              <span className="whitespace-nowrap rounded-full bg-slate-800/80 px-3 py-1.5 text-cyan-300">
                {t("hudDay", { n: data.currentDay })}
              </span>
              <span
                className="flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-800/80 px-3 py-1.5 text-orange-300"
                title={t("hudStreakGloss")}
              >
                <Flame className="h-3.5 w-3.5" aria-hidden /> {data.streak}
              </span>
              <span
                className="flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-800/80 px-3 py-1.5 text-yellow-300"
                title={t("hudXpGloss")}
              >
                <Zap className="h-3.5 w-3.5" aria-hidden /> {data.xp} {t("hudXp")}
              </span>
              <span className="hidden whitespace-nowrap rounded-full bg-slate-800/80 px-3 py-1.5 text-emerald-300 sm:inline">
                {t("hudWeek", { n: data.currentWeek })}
              </span>
              {data.todayScorePct !== null && (
                <span className="hidden whitespace-nowrap rounded-full bg-slate-800/80 px-3 py-1.5 text-violet-300 sm:inline">
                  {t("hudTodayScore", { n: data.todayScorePct })}
                </span>
              )}
              {data.isDemo && (
                <span className="whitespace-nowrap rounded-full bg-amber-500/20 px-3 py-1.5 font-bold text-amber-300">
                  {t("demoMode")}
                </span>
              )}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <span data-tour="langtoggle">
                <LangToggle />
              </span>
              <div className="group relative">
                <button
                  aria-label={data.name}
                  className="compact flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 text-sm font-bold text-slate-950"
                >
                  {data.name.charAt(0).toUpperCase()}
                </button>
                <div className="invisible absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-slate-800 bg-slate-900 p-2 opacity-0 shadow-xl transition-all group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <p className="truncate px-2 py-1 text-sm font-semibold">{data.name}</p>
                  {data.archetype && (
                    <p className="px-2 pb-1 text-xs text-slate-400">{lang === "es" ? data.archetype.es : data.archetype.en}</p>
                  )}
                  <button
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="btn flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-rose-300 hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4" aria-hidden /> {t("logout")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="flex min-w-0 flex-1">
          {/* Main content */}
          <main className="min-w-0 flex-1 p-3 sm:p-5">{children}</main>

          {/* Right intelligence panel — desktop */}
          <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-80 shrink-0 overflow-y-auto border-l border-slate-800 p-4 xl:block">
            <RightPanel data={data} />
          </aside>
        </div>
      </div>

      {/* Floating Aria button — mobile/tablet */}
      <button
        onClick={() => setPanelOpen(true)}
        aria-label="Aria"
        className="pulse-glow fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-emerald-400 xl:hidden"
      >
        <Bot className="h-7 w-7 text-slate-950" aria-hidden />
      </button>
      {panelOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setPanelOpen(false)} aria-hidden />
          <div className="absolute right-0 top-0 h-full w-[88%] max-w-sm overflow-y-auto border-l border-slate-800 bg-[var(--background)] p-4">
            <div className="mb-3 flex justify-end">
              <button onClick={() => setPanelOpen(false)} aria-label={t("close")} className="compact p-2 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <RightPanel data={data} />
          </div>
        </div>
      )}

      {showTour && <Tour onFinish={finishTour} />}
    </div>
  );
}
