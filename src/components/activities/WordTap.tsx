"use client";

// Letter-tap spelling game powering AI Word Forge (progressive letters with a
// hint) and AI Term Scramble (all letters at once, no hints).
import { useEffect, useMemo, useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { shuffle } from "@/lib/utils";
import { sfx } from "@/lib/sound";

type WordSpec = { answer: string; hint: string };

function WordRound({
  word,
  progressive,
  showHint,
  onWordDone,
}: {
  word: WordSpec;
  progressive: boolean;
  showHint: boolean;
  onWordDone: (correctTaps: number, wrongTaps: number) => void;
}) {
  const { t } = useT();
  const letters = useMemo(
    () => shuffle(word.answer.split("").map((ch, i) => ({ ch, id: i }))),
    [word.answer]
  );
  const [pos, setPos] = useState(0); // how many letters of the answer are built
  const [used, setUsed] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState(0);
  const [visible, setVisible] = useState(progressive ? 1 : letters.length);
  const [shakeId, setShakeId] = useState<number | null>(null);

  // progressive reveal: one new letter every 700 ms
  useEffect(() => {
    if (!progressive || visible >= letters.length) return;
    const id = setTimeout(() => setVisible((v) => v + 1), 700);
    return () => clearTimeout(id);
  }, [progressive, visible, letters.length]);

  function tap(tile: { ch: string; id: number }) {
    if (used.has(tile.id)) return;
    sfx.tap();
    if (tile.ch === word.answer[pos]) {
      const nextUsed = new Set(used);
      nextUsed.add(tile.id);
      setUsed(nextUsed);
      const nextPos = pos + 1;
      setPos(nextPos);
      if (nextPos === word.answer.length) {
        sfx.correct();
        onWordDone(word.answer.length, wrong);
      }
    } else {
      sfx.wrong();
      setWrong((w) => w + 1);
      setShakeId(tile.id);
      setTimeout(() => setShakeId(null), 350);
    }
  }

  return (
    <div className="space-y-6 text-center">
      {showHint && <p className="text-sm text-slate-400">💡 {word.hint}</p>}

      {/* built word */}
      <div className="flex flex-wrap justify-center gap-2" aria-label={word.answer.slice(0, pos)}>
        {word.answer.split("").map((_, i) => (
          <span
            key={i}
            className={`flex h-12 w-10 items-center justify-center rounded-lg border text-xl font-bold ${
              i < pos ? "border-emerald-500 bg-emerald-950/60 text-emerald-300" : "border-slate-700 bg-slate-900/60 text-slate-600"
            }`}
          >
            {i < pos ? word.answer[i] : "·"}
          </span>
        ))}
      </div>

      {/* letter pool */}
      <div className="flex flex-wrap justify-center gap-2">
        {letters.slice(0, visible).map((tile) => (
          <button
            key={tile.id}
            onClick={() => tap(tile)}
            disabled={used.has(tile.id)}
            aria-label={tile.ch}
            className={`h-14 w-12 rounded-xl border text-2xl font-bold transition-all ${
              used.has(tile.id)
                ? "border-slate-800 text-slate-700"
                : shakeId === tile.id
                  ? "border-rose-500 bg-rose-950 text-rose-300"
                  : "border-cyan-700 bg-slate-900 text-cyan-200 hover:border-cyan-400"
            }`}
          >
            {tile.ch}
          </button>
        ))}
      </div>

      {wrong > 0 && (
        <p className="text-xs text-rose-400">
          −{wrong} {t("incorrect").toLowerCase()}
        </p>
      )}
    </div>
  );
}

export function WordTap({
  words,
  progressive,
  showHint,
  onDone,
}: {
  words: WordSpec[];
  progressive: boolean;
  showHint: boolean;
  onDone: (correctCount: number, total: number) => void;
}) {
  const { t } = useT();
  const [round, setRound] = useState(0);
  const [tally, setTally] = useState({ correct: 0, wrong: 0 });

  function onWordDone(correctTaps: number, wrongTaps: number) {
    const next = { correct: tally.correct + correctTaps, wrong: tally.wrong + wrongTaps };
    setTally(next);
    if (round + 1 < words.length) {
      setTimeout(() => setRound(round + 1), 600);
    } else {
      setTimeout(() => onDone(next.correct, next.correct + next.wrong), 600);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-slate-400">
        {t("questionOf", { n: round + 1, total: words.length })}
      </p>
      <WordRound
        key={round}
        word={words[round]}
        progressive={progressive}
        showHint={showHint}
        onWordDone={onWordDone}
      />
    </div>
  );
}
