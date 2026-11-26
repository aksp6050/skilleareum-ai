"use client";

import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import { Sparkles } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { ACTIVITY_BY_KEY } from "@/lib/activities";

const GRID = "#1e3a5f";
const TOOLTIP_STYLE = { backgroundColor: "#0b1430", border: "1px solid #1e3a5f", borderRadius: 8, color: "#e2e8f0" };

export function AnalysesView({
  summary,
  kpis,
  daily,
  weekly,
  timeByActivity,
  routeHistory,
}: {
  summary: string | null;
  kpis: { daysCompleted: number; avgScore: number; bestScore: number } | null;
  daily: { day: number; pct: number }[];
  weekly: { week: number; pct: number }[];
  timeByActivity: { key: string; avgSec: number }[];
  routeHistory: { day: number; type: string; reason: string }[];
}) {
  const { t } = useT();

  if (daily.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{t("navAnalyses")}</h1>
        <p className="panel p-6 text-center text-slate-300">{t("noDataYet")}</p>
      </div>
    );
  }

  const timeData = timeByActivity.map((x) => ({
    name: t(ACTIVITY_BY_KEY[x.key].nameKey).replace("AI ", ""),
    min: Math.round((x.avgSec / 60) * 10) / 10,
  }));

  const routeColor: Record<string, string> = {
    accelerated: "text-yellow-300",
    normal: "text-cyan-300",
    remedial: "text-rose-300",
    skip: "text-violet-300",
  };
  const routeLabel: Record<string, string> = {
    accelerated: t("routeAccelerated"),
    normal: t("routeNormal"),
    remedial: t("routeRemedial"),
    skip: "⏭",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("navAnalyses")}</h1>

      {summary && (
        <section className="panel flex items-start gap-3 p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden />
          <p className="text-sm text-slate-200">{summary}</p>
        </section>
      )}

      {kpis && (
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="panel p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">{t("day")}s</p>
            <p className="text-2xl font-bold text-cyan-300">{kpis.daysCompleted}</p>
          </div>
          <div className="panel p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Avg</p>
            <p className="text-2xl font-bold text-emerald-300">{kpis.avgScore}%</p>
          </div>
          <div className="panel p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Best</p>
            <p className="text-2xl font-bold text-yellow-300">{kpis.bestScore}%</p>
          </div>
        </section>
      )}

      <section className="panel p-4">
        <h2 className="mb-1 font-bold">{t("dailyScores")}</h2>
        <p className="mb-3 text-xs text-slate-400">{t("dailyScoresGloss")}</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={daily}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
              <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="pct" stroke="#22d3ee" strokeWidth={2} dot={{ fill: "#22d3ee" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel p-4">
        <h2 className="mb-1 font-bold">{t("weeklyScores")}</h2>
        <p className="mb-3 text-xs text-slate-400">{t("weeklyScoresGloss")}</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
              <XAxis dataKey="week" stroke="#64748b" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="pct" fill="#4ade80" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {timeData.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-1 font-bold">{t("timeOnTask")}</h2>
          <p className="mb-3 text-xs text-slate-400">{t("timeOnTaskGloss")}</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeData} layout="vertical">
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis type="number" stroke="#64748b" fontSize={12} unit="m" />
                <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={11} width={110} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="min" fill="#a78bfa" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {routeHistory.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-1 font-bold">{t("routeHistory")}</h2>
          <p className="mb-3 text-xs text-slate-400">{t("routeHistoryGloss")}</p>
          <ol className="space-y-2">
            {routeHistory.map((r, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-500" aria-hidden />
                <div>
                  <span className={`font-bold ${routeColor[r.type] ?? "text-slate-300"}`}>
                    {t("day")} {r.day}: {routeLabel[r.type] ?? r.type}
                  </span>
                  <p className="text-xs text-slate-400">{r.reason}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
