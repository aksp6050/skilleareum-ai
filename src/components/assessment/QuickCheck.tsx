"use client";

// AI Assessment — THE daily assessment, the 14th tile under the 13 activities.
// Flow: 10 curated questions from the Excel bank for the learner's current
// week (Assessment Agent) → answers submitted to the SuperMind
// (assessment_submitted event) → Dynamic Roadmap Agent reads the score from
// the SuperMind bridge and re-routes:
//       > 80  accelerated  ·  60-80  continue  ·  < 60  slow-learner path
// Unlimited retakes: each submission completes the current day and advances.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { Brain, X, Zap, ArrowRight, LifeBuoy } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import type { StringKey } from "@/lib/i18n";

type Question = { question: string; options: string[]; correct: number; area: string };
type Phase = "closed" | "loading" | "quiz" | "submitting" | "result" | "error";

const ROUTE_META: Record<string, { labelKey: StringKey; icon: typeof Zap; cls: string }> = {
  accelerated: { labelKey: "routeAccelerated", icon: Zap, cls: "border-yellow-600 bg-yellow-950/40 text-yellow-300" },
  skip: { labelKey: "routeSkip", icon: Zap, cls: "border-violet-600 bg-violet-950/40 text-violet-300" },
  normal: { labelKey: "routeNormal", icon: ArrowRight, cls: "border-cyan-600 bg-cyan-950/40 text-cyan-300" },
  remedial: { labelKey: "routeRemedial", icon: LifeBuoy, cls: "border-rose-600 bg-rose-950/40 text-rose-300" },
};

export function QuickCheck({ openSignal = 0 }: { openSignal?: number }) {
  const { t } = useT();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("closed");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<{ pct: number; route: string; reason: string } | null>(null);

  // The "validation ready" banner and /ai-assessment redirects open the same
  // assessment by bumping openSignal.
  useEffect(() => {
    if (openSignal > 0) open();
  }, [openSignal]);

  async function open() {
    setPhase("loading");
    setIdx(0);
    setAnswers([]);
    try {
      const res = await fetch("/api/agents/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const gen = await res.json();
      if (!res.ok || !gen.questions?.length) throw new Error("no questions");
      setQuestions(gen.questions);
      setPhase("quiz");
    } catch {
      setPhase("error");
    }
  }

  async function choose(opt: number) {
    const next = [...answers];
    next[idx] = opt;
    setAnswers(next);
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      return;
    }
    // Last answer — send everything to the SuperMind. It scores, then the
    // Roadmap Agent reads the score from the merged state and mutates the map.
    setPhase("submitting");
    try {
      const res = await fetch("/api/supermind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "assessment_submitted", payload: { questions, answers: next } }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error("submit failed");
      const pct = d.result?.percentage ?? 0;
      if (pct > 80) confetti({ particleCount: 140, spread: 80 });
      setResult({
        pct,
        route: d.result?.route ?? "normal",
        reason: d.messages?.[0] ?? d.result?.routeNote ?? "",
      });
      setPhase("result");
    } catch {
      setPhase("error");
    }
  }

  function close() {
    setPhase("closed");
    router.refresh(); // journey strip + HUD pick up the new route/day
  }

  const routeMeta = result ? (ROUTE_META[result.route] ?? ROUTE_META.normal) : ROUTE_META.normal;
  const RouteIcon = routeMeta.icon;

  return (
    <>
      {/* The button under the 13 activity tiles */}
      <button
        onClick={open}
        disabled={phase !== "closed"}
        className="panel btn group mt-3 flex w-full items-center gap-4 border-cyan-800 p-4 text-left transition-colors hover:border-cyan-500 disabled:opacity-60"
        aria-label={t("quickCheckButton")}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500">
          <Brain className="h-6 w-6 text-slate-950" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block font-bold text-cyan-200 group-hover:text-white">{t("quickCheckButton")}</span>
          <span className="block text-xs text-slate-400">{t("quickCheckDesc")}</span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-cyan-400" aria-hidden />
      </button>

      {/* Modal */}
      {phase !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4" role="dialog" aria-modal="true" aria-label={t("quickCheckTitle")}>
          <div className="panel max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <header className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Brain className="h-5 w-5 text-cyan-400" aria-hidden /> {t("quickCheckTitle")}
              </h2>
              <button onClick={close} aria-label={t("close")} className="compact rounded-lg p-2 text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </header>

            {phase === "loading" && (
              <div className="flex flex-col items-center gap-4 py-10 text-center">
                <Mascot size={80} state="talking" />
                <p className="text-slate-300">{t("loading")}</p>
              </div>
            )}

            {phase === "error" && (
              <div className="flex flex-col items-center gap-4 py-8 text-center">
                <Mascot size={80} />
                <p className="text-slate-300">{t("ariaHiccup")}</p>
                <button onClick={open} className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400">
                  {t("retry")}
                </button>
              </div>
            )}

            {phase === "quiz" && questions[idx] && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>{t("questionOf", { n: idx + 1, total: questions.length })}</span>
                  <span className="text-xs uppercase tracking-wide">{questions[idx].area}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800" aria-hidden>
                  <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${((idx + 1) / questions.length) * 100}%` }} />
                </div>
                <h3 className="text-lg font-bold leading-snug">{questions[idx].question}</h3>
                <div className="flex flex-col gap-2.5">
                  {questions[idx].options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => choose(i)}
                      className="btn rounded-xl border border-slate-700 bg-slate-900/60 px-5 py-3.5 text-left hover:border-cyan-600"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {phase === "submitting" && (
              <div className="flex flex-col items-center gap-4 py-10 text-center">
                <Mascot size={80} state="talking" />
                <p className="text-slate-300">{t("mentorThinking")}</p>
                <div className="w-full space-y-3" aria-hidden>
                  <div className="shimmer h-4 w-full rounded" />
                  <div className="shimmer h-4 w-2/3 rounded" />
                </div>
              </div>
            )}

            {phase === "result" && result && (
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <Mascot size={100} state={result.pct >= 60 ? "celebrating" : "talking"} />
                <p className="text-sm uppercase tracking-wide text-slate-400">{t("quickCheckScore")}</p>
                <p className="text-5xl font-extrabold text-emerald-400">{result.pct}%</p>

                <div className={`flex w-full flex-col items-center gap-2 rounded-xl border p-4 ${routeMeta.cls}`}>
                  <p className="text-xs font-bold uppercase tracking-wide opacity-80">{t("quickCheckNewRoute")}</p>
                  <p className="flex items-center gap-2 text-xl font-bold">
                    <RouteIcon className="h-5 w-5" aria-hidden /> {t(routeMeta.labelKey)}
                  </p>
                  {result.reason && <p className="text-sm opacity-90">{result.reason}</p>}
                </div>

                <button onClick={close} className="btn rounded-full bg-cyan-500 px-10 py-3 font-bold text-slate-950 hover:bg-cyan-400">
                  {t("done")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
