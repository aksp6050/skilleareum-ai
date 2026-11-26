"use client";

// The 37-day journey map. `full` renders the five themed-week sections used
// on /learning-path; otherwise a compact strip for the dashboard.
import { useT } from "@/components/LanguageProvider";
import { weekOfDay } from "@/lib/utils";

const WEEK_THEMES: Record<number, { en: string; es: string }> = {
  1: { en: "AI Foundations", es: "Fundamentos de IA" },
  2: { en: "Machine Learning", es: "Aprendizaje automático" },
  3: { en: "Deep Learning", es: "Aprendizaje profundo" },
  4: { en: "Agentic AI", es: "IA agéntica" },
  5: { en: "Deployment & Mastery", es: "Despliegue y maestría" },
};

export function JourneyMap({
  currentDay,
  scores,
  mutations,
  full = false,
}: {
  currentDay: number;
  scores: Record<number, number>;
  mutations: Record<string, string>;
  full?: boolean;
}) {
  const { t, lang } = useT();

  function tile(d: number) {
    const isPast = d < currentDay;
    const isToday = d === currentDay;
    const mutation = mutations[String(d)];
    const stateClass = isToday
      ? "tile-today"
      : mutation === "accelerated"
        ? "tile-accelerated"
        : mutation === "remedial"
          ? "tile-remedial"
          : isPast
            ? "tile-done"
            : "border-slate-800 opacity-60";
    const icon = mutation === "accelerated" ? "⚡" : mutation === "remedial" ? "🔄" : mutation === "skip" ? "⏭" : "";

    return (
      <div
        key={d}
        className={`panel flex flex-col items-center justify-center border p-2 text-center ${stateClass}`}
        aria-label={`${t("day")} ${d}${isToday ? " — " + t("today") : ""}${scores[d] !== undefined ? `, ${scores[d]}%` : ""}`}
      >
        <span className="text-xs font-bold">
          {d} {icon}
        </span>
        <span className="text-[10px] text-slate-400">
          {isToday ? t("today") : scores[d] !== undefined ? `${scores[d]}%` : isPast ? "—" : "🔒"}
        </span>
      </div>
    );
  }

  if (!full) {
    return (
      <div className="grid grid-cols-10 gap-1.5 sm:gap-2 md:grid-cols-13" data-tour="journey">
        {Array.from({ length: 37 }, (_, i) => tile(i + 1))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {[1, 2, 3, 4, 5].map((w) => {
        const days = Array.from({ length: 37 }, (_, i) => i + 1).filter((d) => weekOfDay(d) === w);
        return (
          <section key={w} className="panel p-4">
            <h2 className="mb-3 flex items-center gap-2 font-bold">
              <span className={`rounded-full px-3 py-1 text-xs ${w === weekOfDay(currentDay) ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                {t("week")} {w}
              </span>
              {WEEK_THEMES[w][lang]}
            </h2>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">{days.map(tile)}</div>
          </section>
        );
      })}
    </div>
  );
}
