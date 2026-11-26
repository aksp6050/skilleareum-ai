"use client";

import Link from "next/link";
import { useT } from "@/components/LanguageProvider";
import { ActivityTiles, type TileProgress } from "./ActivityTiles";

export function MyJourneyView(props: {
  day: number;
  doneMap: TileProgress;
  doneCount: number;
  allDone: boolean;
  validationDone: boolean;
  history: { day: number; pct: number }[];
}) {
  const { t } = useT();
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{t("navMyJourney")}</h1>
        <p className="text-sm text-slate-400">
          {t("hudDay", { n: props.day })} · {props.doneCount}/13
        </p>
      </header>

      {props.doneCount === 0 && (
        <p className="panel p-4 text-sm text-emerald-300">{t("noActivitiesYet")}</p>
      )}

      <section data-tour="activities">
        <h2 className="mb-3 text-lg font-bold">{t("todaysActivitiesTitle")}</h2>
        <ActivityTiles done={props.doneMap} compactGrid />
      </section>

      {props.allDone && !props.validationDone && (
        <Link
          href="/ai-assessment"
          className="panel pulse-glow block border-cyan-500 p-4 text-center font-bold text-cyan-300 hover:text-white"
        >
          ✅ {t("validationReady")} → {t("startValidation")}
        </Link>
      )}

      {props.history.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-3 font-bold">{t("dailyScores")}</h2>
          <ol className="space-y-2 text-sm">
            {props.history.map((h) => (
              <li key={h.day} className="flex items-center gap-3">
                <span className="w-16 font-mono text-slate-400">{t("day")} {h.day}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${h.pct >= 85 ? "bg-emerald-500" : h.pct >= 70 ? "bg-cyan-500" : "bg-rose-500"}`}
                    style={{ width: `${h.pct}%` }}
                  />
                </div>
                <span className="w-12 text-right font-bold">{h.pct}%</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
