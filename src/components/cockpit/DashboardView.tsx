"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useT } from "@/components/LanguageProvider";
import { ACTIVITY_BY_KEY } from "@/lib/activities";
import { ActivityTiles, type TileProgress } from "./ActivityTiles";
import { JourneyMap } from "./JourneyMap";
import { QuickCheck } from "@/components/assessment/QuickCheck";

function Meter({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div className="panel p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 rounded-full bg-slate-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <span className="text-lg font-bold">{pct}%</span>
      </div>
    </div>
  );
}

export function DashboardView(props: {
  currentDay: number;
  doneMap: TileProgress;
  doneCount: number;
  allDone: boolean;
  validationDone: boolean;
  overallPct: number;
  todayPct: number;
  weeklyAvg: number;
  streak: number;
  scores: Record<number, number>;
  mutations: Record<string, string>;
  autoOpenCheck?: boolean;
}) {
  const { t } = useT();
  const [resumeKey, setResumeKey] = useState<string | null>(null);
  // Bumping this opens the AI Assessment (QuickCheck) modal; starts at 1 when
  // the page was reached via /ai-assessment (redirected with ?check=1).
  const [checkSignal, setCheckSignal] = useState(props.autoOpenCheck ? 1 : 0);

  useEffect(() => {
    const k = localStorage.getItem("skill-inprogress");
    if (k && ACTIVITY_BY_KEY[k] && !props.doneMap[k]?.passed) setResumeKey(k);
  }, [props.doneMap]);

  return (
    <div className="space-y-6">
      {/* Resume banner */}
      {resumeKey && (
        <Link
          href={`/activity/${resumeKey}`}
          className="panel block border-amber-600 p-4 text-sm font-semibold text-amber-300 hover:text-white"
        >
          ⏸ {t("resumePrompt", { activity: t(ACTIVITY_BY_KEY[resumeKey].nameKey) })} → {t("resume")}
        </Link>
      )}
      {/* Meters */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Meter label={t("overallProgress")} pct={props.overallPct} color="bg-cyan-500" />
        <Meter label={t("todayProgress")} pct={props.todayPct} color="bg-emerald-500" />
        <Meter label={t("weeklyScore")} pct={props.weeklyAvg} color="bg-violet-500" />
        <Meter label={t("mentorLevel")} pct={Math.min(100, Math.round((props.currentDay / 37) * 100))} color="bg-amber-500" />
      </div>

      {props.streak === 0 && props.doneCount === 0 && (
        <p className="panel p-4 text-sm text-emerald-300">{t("streakEmpty")}</p>
      )}

      {/* Day complete banner — opens the same AI Assessment as the tile below */}
      {props.allDone && !props.validationDone && (
        <button
          onClick={() => setCheckSignal((s) => s + 1)}
          className="panel pulse-glow btn block w-full border-cyan-500 p-4 text-center font-bold text-cyan-300 hover:text-white"
        >
          ✅ {t("validationReady")} → {t("startValidation")}
        </button>
      )}

      {/* Today's 13 activities */}
      <section data-tour="activities">
        <h2 className="mb-3 text-lg font-bold">{t("todaysActivitiesTitle")}</h2>
        <ActivityTiles done={props.doneMap} />
        {/* AI Assessment — 10 Excel questions → SuperMind → Dynamic Roadmap */}
        <QuickCheck openSignal={checkSignal} />
      </section>

      {/* Journey strip */}
      <section>
        <h2 className="mb-3 text-lg font-bold">{t("journeyTitle")}</h2>
        <JourneyMap currentDay={props.currentDay} scores={props.scores} mutations={props.mutations} />
      </section>
    </div>
  );
}
