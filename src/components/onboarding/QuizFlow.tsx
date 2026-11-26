"use client";

// Generic one-question-per-screen quiz used by all three onboarding steps.
// Big buttons, progress bar, back always works, optional intro screen,
// "What's this?" gloss from Aria.

import { useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";

export type QuizQuestion = { q: string; options: string[] };

export function QuizFlow({
  title,
  gloss,
  intro,
  questions,
  onDone,
}: {
  title: string;
  gloss: string;
  intro?: { heading: string; body: string };
  questions: QuizQuestion[];
  onDone: (answers: number[]) => void;
}) {
  const { t } = useT();
  const [started, setStarted] = useState(!intro);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showGloss, setShowGloss] = useState(false);

  if (!started && intro) {
    return (
      <div className="panel mx-auto flex w-full max-w-xl flex-col items-center gap-6 p-8 text-center">
        <Mascot size={110} state="talking" />
        <h1 className="text-2xl font-bold">{intro.heading}</h1>
        <p className="text-slate-300">{intro.body}</p>
        <button
          onClick={() => setStarted(true)}
          className="btn rounded-full bg-cyan-500 px-10 py-4 text-lg font-bold text-slate-950 hover:bg-cyan-400"
        >
          {t("start")}
        </button>
      </div>
    );
  }

  const question = questions[idx];
  const progress = ((idx + 1) / questions.length) * 100;

  function choose(optionIdx: number) {
    const next = [...answers];
    next[idx] = optionIdx;
    setAnswers(next);
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
    } else {
      onDone(next);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      {/* progress */}
      <div className="mb-2 flex items-center justify-between text-sm text-slate-400">
        <span>{t("questionOf", { n: idx + 1, total: questions.length })}</span>
        <button
          onClick={() => setShowGloss(!showGloss)}
          className="compact flex items-center gap-1 rounded-full border border-cyan-800 px-3 py-1 text-cyan-300 hover:text-white"
          aria-expanded={showGloss}
        >
          <span aria-hidden>?</span> {t("whatsThis")}
        </button>
      </div>
      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={idx + 1} aria-valuemin={1} aria-valuemax={questions.length}>
        <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${progress}%` }} />
      </div>

      {showGloss && (
        <div className="panel mb-4 flex items-start gap-3 p-4">
          <Mascot size={44} state="talking" />
          <p className="text-sm text-slate-300">{gloss}</p>
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-cyan-400">{title}</h2>
      <h1 className="mb-6 text-2xl font-bold leading-snug">{question.q}</h1>

      <div className="flex flex-col gap-3">
        {question.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => choose(i)}
            className={`btn rounded-xl border px-5 py-4 text-left text-lg transition-colors ${
              answers[idx] === i
                ? "border-cyan-400 bg-cyan-950/60"
                : "border-slate-700 bg-slate-900/60 hover:border-cyan-600"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {idx > 0 && (
          <button
            onClick={() => setIdx(idx - 1)}
            className="btn rounded-full border border-slate-700 px-6 py-2 text-slate-300 hover:text-white"
          >
            ← {t("back")}
          </button>
        )}
      </div>
    </div>
  );
}
