"use client";

// The Intelligence Panel: Aria widget, learning type + traits, skill radar,
// weekly milestones, AI tool launcher.
import { useEffect, useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { RadarChart } from "./RadarChart";
import type { ShellData } from "./types";
import type { StringKey } from "@/lib/i18n";

const VARC_KEYS: ("V" | "A" | "R" | "K")[] = ["V", "A", "R", "K"];
const STYLE_LABEL: Record<string, StringKey> = { V: "styleV", A: "styleA", R: "styleR", K: "styleK" };
const STYLE_GLOSS: Record<string, StringKey> = { V: "styleVGloss", A: "styleAGloss", R: "styleRGloss", K: "styleKGloss" };
const TRAITS: { key: string; label: StringKey; gloss: StringKey }[] = [
  { key: "curiosity", label: "traitCuriosity", gloss: "traitCuriosityGloss" },
  { key: "persistence", label: "traitPersistence", gloss: "traitPersistenceGloss" },
  { key: "analytical", label: "traitAnalytical", gloss: "traitAnalyticalGloss" },
  { key: "creativity", label: "traitCreativity", gloss: "traitCreativityGloss" },
  { key: "adaptability", label: "traitAdaptability", gloss: "traitAdaptabilityGloss" },
];

export function RightPanel({ data }: { data: ShellData }) {
  const { t, lang } = useT();
  const [ariaMsg, setAriaMsg] = useState<string>("");
  const [quickMsg, setQuickMsg] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Daily briefing via the SuperMind; graceful fallback when offline/mock.
    fetch("/api/supermind", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "day_launched" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const msg = d?.state?.mentor?.dailyBriefing;
        if (msg) setAriaMsg(msg);
      })
      .catch(() => {});
  }, [lang]);

  async function quickAction(type: "hint" | "explain" | "motivate") {
    setBusy(true);
    setQuickMsg("");
    try {
      const res = await fetch("/api/agents/mentor?action=guidance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: type === "hint" ? "explain" : type }),
      });
      const d = await res.json();
      setQuickMsg(d.message ?? t("ariaHiccup"));
    } catch {
      setQuickMsg(t("ariaHiccup"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Aria mentor widget */}
      <section className="panel p-4" aria-label={t("yourGuide")}>
        <div className="mb-3 flex items-center gap-3">
          <div className="pulse-glow h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-cyan-400 to-emerald-400" aria-hidden />
          <div>
            <h3 className="font-bold">Aria</h3>
            <p className="text-xs text-slate-400">{t("yourGuide")}</p>
          </div>
        </div>
        <p className="mb-3 text-sm text-slate-300">{quickMsg || ariaMsg || t("mentorEmpty")}</p>
        <div className="flex flex-wrap gap-2 compact">
          {(["hint", "explain", "motivate"] as const).map((a) => (
            <button
              key={a}
              onClick={() => quickAction(a)}
              disabled={busy}
              aria-label={t(a === "hint" ? "hint" : a === "explain" ? "explain" : "motivate")}
              className="rounded-full border border-cyan-800 px-3 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-950 disabled:opacity-50"
            >
              {t(a === "hint" ? "hint" : a === "explain" ? "explain" : "motivate")}
            </button>
          ))}
        </div>
        {busy && <p className="mt-2 text-xs text-slate-500">{t("mentorThinking")}</p>}
      </section>

      {/* Learning type + traits */}
      <section className="panel p-4" aria-label={t("learningType")}>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">{t("learningType")}</h3>
        <div className="mb-3 flex gap-2">
          {VARC_KEYS.map((k) => (
            <span
              key={k}
              title={t(STYLE_GLOSS[k])}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                data.varc === k ? "bg-emerald-500 text-slate-950" : "border border-slate-700 text-slate-400"
              }`}
            >
              {t(STYLE_LABEL[k])}
            </span>
          ))}
        </div>
        <div className="space-y-2">
          {TRAITS.map((tr) => (
            <div key={tr.key} title={t(tr.gloss)}>
              <div className="mb-0.5 flex justify-between text-xs">
                <span className="text-slate-300">{t(tr.label)}</span>
                <span className="text-slate-500">{data.traits[tr.key] ?? 50}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-500"
                  style={{ width: `${data.traits[tr.key] ?? 50}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Skill radar */}
      <section className="panel flex flex-col items-center p-4" aria-label={t("skillRadar")} data-tour="radar">
        <h3 className="mb-1 self-start text-sm font-bold uppercase tracking-wide text-slate-400">{t("skillRadar")}</h3>
        <RadarChart skills={data.skills} size={230} />
      </section>

      {/* Weekly milestones */}
      <section className="panel p-4" aria-label={t("weeklyMilestones")}>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">{t("weeklyMilestones")}</h3>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((w) => (
            <div
              key={w}
              className={`h-3 flex-1 rounded-full ${
                w < data.currentWeek
                  ? "bg-emerald-500"
                  : w === data.currentWeek
                    ? "pulse-glow bg-cyan-500"
                    : "bg-slate-800"
              }`}
              title={`${t("week")} ${w}`}
              aria-label={`${t("week")} ${w}${w === data.currentWeek ? " — " + t("today") : ""}`}
            />
          ))}
        </div>
      </section>

      {/* Tool launcher */}
      <section className="panel p-4" aria-label={t("toolLauncher")}>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">{t("toolLauncher")}</h3>
        <div className="grid grid-cols-4 gap-2 compact">
          {data.tools.slice(0, 20).map((tool) => (
            <a
              key={tool.name}
              href={tool.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              title={`${tool.name} — ${tool.category}`}
              aria-label={tool.name}
              className="flex h-11 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/60 text-[10px] font-bold text-slate-300 hover:border-cyan-600 hover:text-white"
            >
              {tool.name.slice(0, 6)}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
