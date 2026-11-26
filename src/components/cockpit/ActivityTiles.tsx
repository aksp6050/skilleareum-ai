"use client";

// Today's 13 activity tiles with the sequential unlock queue.
import Link from "next/link";
import { Lock, CheckCircle2 } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { ACTIVITIES } from "@/lib/activities";

export type TileProgress = Record<string, { percentage: number; passed: boolean }>;

export function ActivityTiles({
  done,
  compactGrid = false,
}: {
  done: TileProgress;
  compactGrid?: boolean;
}) {
  const { t } = useT();
  const isDone = (key: string) => done[key]?.passed === true;
  const firstOpenIdx = ACTIVITIES.findIndex((a) => !isDone(a.key));

  return (
    <div>
      {/* 13 progress dots */}
      <div className="mb-3 flex gap-1.5" aria-hidden>
        {ACTIVITIES.map((a, i) => (
          <span
            key={a.key}
            className={`h-2 flex-1 rounded-full ${
              isDone(a.key) ? "bg-emerald-500" : i === firstOpenIdx ? "bg-cyan-400" : "bg-slate-800"
            }`}
          />
        ))}
      </div>

      <div className={`grid gap-3 grid-cols-2 ${compactGrid ? "sm:grid-cols-3 lg:grid-cols-4" : "sm:grid-cols-3 xl:grid-cols-4"}`}>
        {ACTIVITIES.map((a, i) => {
          const completed = isDone(a.key);
          const unlocked = completed || i === firstOpenIdx || firstOpenIdx === -1;
          const prevName = i > 0 ? t(ACTIVITIES[i - 1].nameKey) : "";

          const inner = (
            <>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-2xl" aria-hidden>{a.emoji}</span>
                {completed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-label={t("activityDone")} />
                ) : !unlocked ? (
                  <Lock className="h-4 w-4 text-slate-500" aria-label={t("activityLocked")} />
                ) : null}
              </div>
              <p className="text-sm font-semibold leading-tight">{t(a.nameKey)}</p>
              <p className="mt-1 text-xs text-slate-500">
                {completed ? `${done[a.key].percentage}%` : `+${a.xp} XP`}
              </p>
            </>
          );

          if (!unlocked) {
            return (
              <div
                key={a.key}
                title={t("finishPrevious", { prev: prevName })}
                aria-label={`${t(a.nameKey)} — ${t("activityLocked")}. ${t("finishPrevious", { prev: prevName })}`}
                className="panel cursor-not-allowed p-3 opacity-50"
              >
                {inner}
              </div>
            );
          }
          return (
            <Link
              key={a.key}
              href={`/activity/${a.key}`}
              title={t(a.whyKey)}
              aria-label={t(a.nameKey)}
              className={`panel block p-3 transition-transform hover:-translate-y-0.5 hover:border-cyan-600 ${
                completed ? "tile-done" : "tile-today"
              }`}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
