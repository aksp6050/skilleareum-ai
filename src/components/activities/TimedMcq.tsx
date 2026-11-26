"use client";

// Generic timed MCQ runner shared by RapidFire, Symbol Decode, Myth Breaker,
// Tool Arena, Insight Vault and the single-question activities.
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { sfx } from "@/lib/sound";

export type McqItem = {
  prompt: string;
  emoji?: string;
  options: string[];
  correct: number;
  explanation?: string;
};

export function TimedMcq({
  questions,
  secondsPer = 0,
  showExplanation = false,
  bigOptions = false,
  onDone,
}: {
  questions: McqItem[];
  /** 0 = untimed */
  secondsPer?: number;
  showExplanation?: boolean;
  bigOptions?: boolean;
  onDone: (correctCount: number, picks: number[]) => void;
}) {
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(secondsPer);
  const [picked, setPicked] = useState<number | null>(null);
  const [showExp, setShowExp] = useState(false);
  const correctRef = useRef(0);
  const picksRef = useRef<number[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = questions[idx];

  const advance = useCallback(() => {
    setShowExp(false);
    setPicked(null);
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setLeft(secondsPer);
    } else {
      onDone(correctRef.current, picksRef.current);
    }
  }, [idx, questions.length, secondsPer, onDone]);

  const answer = useCallback(
    (opt: number) => {
      if (picked !== null) return;
      if (timerRef.current) clearInterval(timerRef.current);
      setPicked(opt);
      picksRef.current[idx] = opt;
      const right = opt === q.correct;
      if (right) {
        correctRef.current++;
        sfx.correct();
      } else {
        sfx.wrong();
      }
      if (showExplanation && q.explanation) {
        setShowExp(true);
      } else {
        setTimeout(advance, 700);
      }
    },
    [picked, idx, q, showExplanation, advance]
  );

  // countdown
  useEffect(() => {
    if (!secondsPer || picked !== null) return;
    timerRef.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          // time out = wrong answer (-1 = no pick)
          setPicked(-1);
          picksRef.current[idx] = -1;
          sfx.wrong();
          if (showExplanation && q.explanation) setShowExp(true);
          else setTimeout(advance, 700);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [idx, secondsPer, picked, q, showExplanation, advance]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>{t("questionOf", { n: idx + 1, total: questions.length })}</span>
        {secondsPer > 0 && (
          <span
            className={`rounded-full px-3 py-1 font-mono font-bold ${left <= 3 ? "bg-rose-950 text-rose-300" : "bg-slate-800 text-cyan-300"}`}
            aria-label={`${t("timeLeft")}: ${left}s`}
          >
            ⏱ {left}s
          </span>
        )}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800" aria-hidden>
        <div
          className="h-full rounded-full bg-cyan-500 transition-all"
          style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
        />
      </div>

      {q.emoji && (
        <p className="py-4 text-center text-6xl tracking-widest" aria-label={q.emoji}>
          {q.emoji}
        </p>
      )}
      {q.prompt && <h2 className="text-xl font-bold leading-snug">{q.prompt}</h2>}

      <div className={`grid gap-3 ${bigOptions ? "sm:grid-cols-2" : "grid-cols-1"}`}>
        {q.options.map((opt, i) => {
          let cls = "border-slate-700 bg-slate-900/60 hover:border-cyan-600";
          if (picked !== null) {
            if (i === q.correct) cls = "border-emerald-500 bg-emerald-950/60";
            else if (i === picked) cls = "border-rose-500 bg-rose-950/60";
            else cls = "border-slate-800 opacity-50";
          }
          return (
            <button
              key={i}
              onClick={() => answer(i)}
              disabled={picked !== null}
              className={`btn rounded-xl border px-5 text-left transition-colors ${bigOptions ? "py-6 text-center text-lg font-bold" : "py-4"} ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {picked !== null && !showExp && (
        <p className={`text-center font-bold ${picked === q.correct ? "text-emerald-400" : "text-rose-400"}`} role="status">
          {picked === q.correct ? t("correct") : t("incorrect")}
        </p>
      )}

      {showExp && (
        <div className="panel space-y-3 p-4" role="status">
          <p className={`font-bold ${picked === q.correct ? "text-emerald-400" : "text-rose-400"}`}>
            {picked === q.correct ? t("correct") : t("incorrect")}
          </p>
          <p className="text-sm text-slate-300">{q.explanation}</p>
          <button
            onClick={advance}
            className="btn w-full rounded-full bg-cyan-500 py-2 font-bold text-slate-950 hover:bg-cyan-400"
          >
            {t("continue")}
          </button>
        </div>
      )}
    </div>
  );
}
