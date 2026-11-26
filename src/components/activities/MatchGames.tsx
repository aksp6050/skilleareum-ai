"use client";

// AI Concept Match (term ↔ definition pairing) and AI Memory Grid
// (memorize-then-flip pairs with a tap budget).
import { useEffect, useMemo, useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { shuffle } from "@/lib/utils";
import { sfx } from "@/lib/sound";

export function ConceptMatch({
  pairs,
  onDone,
}: {
  pairs: { term: string; definition: string }[];
  onDone: (correctCount: number, total: number) => void;
}) {
  const { t } = useT();
  const defs = useMemo(() => shuffle(pairs.map((p, i) => ({ text: p.definition, pairIdx: i }))), [pairs]);
  const [selectedTerm, setSelectedTerm] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);

  function tapDef(d: { pairIdx: number }, defIdx: number) {
    if (selectedTerm === null || matched.has(d.pairIdx)) return;
    if (d.pairIdx === selectedTerm) {
      sfx.correct();
      const next = new Set(matched);
      next.add(d.pairIdx);
      setMatched(next);
      setSelectedTerm(null);
      if (next.size === pairs.length) {
        setTimeout(() => onDone(pairs.length, pairs.length + misses), 600);
      }
    } else {
      sfx.wrong();
      setMisses((m) => m + 1);
      setFlash(defIdx);
      setTimeout(() => setFlash(null), 350);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-slate-400">
        {t("pairsFound")}: {matched.size}/{pairs.length}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {pairs.map((p, i) => (
            <button
              key={i}
              onClick={() => !matched.has(i) && setSelectedTerm(i)}
              disabled={matched.has(i)}
              className={`btn w-full rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
                matched.has(i)
                  ? "border-emerald-700 bg-emerald-950/40 text-emerald-300 opacity-60"
                  : selectedTerm === i
                    ? "border-cyan-400 bg-cyan-950/60"
                    : "border-slate-700 bg-slate-900/60 hover:border-cyan-600"
              }`}
            >
              {p.term}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {defs.map((d, i) => (
            <button
              key={i}
              onClick={() => tapDef(d, i)}
              disabled={matched.has(d.pairIdx)}
              className={`btn w-full rounded-xl border px-3 py-3 text-left text-xs transition-colors ${
                matched.has(d.pairIdx)
                  ? "border-emerald-700 bg-emerald-950/40 text-emerald-300 opacity-60"
                  : flash === i
                    ? "border-rose-500 bg-rose-950/60"
                    : "border-slate-700 bg-slate-900/60 hover:border-cyan-600"
              }`}
            >
              {d.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const MEMORIZE_SECONDS = 10;
const TAP_BUDGET = 10;

export function MemoryGrid({
  pairs,
  onDone,
}: {
  pairs: { key: string; text: string }[];
  onDone: (correctCount: number, total: number) => void;
}) {
  const { t } = useT();
  const tiles = useMemo(
    () => shuffle(pairs.flatMap((p, i) => [{ pairIdx: i, text: p.text, id: i * 2 }, { pairIdx: i, text: p.text, id: i * 2 + 1 }])),
    [pairs]
  );
  const [memorizeLeft, setMemorizeLeft] = useState(MEMORIZE_SECONDS);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState<number[]>([]); // tile ids currently flipped
  const [taps, setTaps] = useState(0);
  const [foundPairs, setFoundPairs] = useState(0);

  // memorize countdown
  useEffect(() => {
    if (memorizeLeft <= 0) return;
    const id = setTimeout(() => setMemorizeLeft(memorizeLeft - 1), 1000);
    return () => clearTimeout(id);
  }, [memorizeLeft]);

  const memorizing = memorizeLeft > 0;

  function tap(tileId: number) {
    if (memorizing || revealed.has(tileId) || open.includes(tileId) || open.length >= 2) return;
    if (taps >= TAP_BUDGET) return;
    sfx.tap();
    const nextTaps = taps + 1;
    setTaps(nextTaps);
    const nextOpen = [...open, tileId];
    setOpen(nextOpen);

    if (nextOpen.length === 2) {
      const [a, b] = nextOpen.map((id) => tiles.find((tl) => tl.id === id)!);
      const isMatch = a.pairIdx === b.pairIdx;
      setTimeout(() => {
        if (isMatch) {
          sfx.correct();
          const nextRevealed = new Set(revealed);
          nextRevealed.add(a.id);
          nextRevealed.add(b.id);
          setRevealed(nextRevealed);
          const nf = foundPairs + 1;
          setFoundPairs(nf);
          setOpen([]);
          if (nf === pairs.length || nextTaps >= TAP_BUDGET) {
            setTimeout(() => onDone(nf, pairs.length), 500);
          }
        } else {
          sfx.wrong();
          setOpen([]);
          if (nextTaps >= TAP_BUDGET) {
            setTimeout(() => onDone(foundPairs, pairs.length), 500);
          }
        }
      }, 650);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        {memorizing ? (
          <span className="rounded-full bg-amber-950 px-3 py-1 font-bold text-amber-300">
            {t("memorize")} {memorizeLeft}s
          </span>
        ) : (
          <span className="rounded-full bg-slate-800 px-3 py-1 text-cyan-300">
            {t("tapsLeft")}: {TAP_BUDGET - taps}
          </span>
        )}
        <span className="text-slate-400">
          {t("pairsFound")}: {foundPairs}/{pairs.length}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {tiles.map((tile) => {
          const faceUp = memorizing || revealed.has(tile.id) || open.includes(tile.id);
          return (
            <button
              key={tile.id}
              onClick={() => tap(tile.id)}
              disabled={memorizing || revealed.has(tile.id)}
              aria-label={faceUp ? tile.text : "?"}
              className={`flex aspect-square items-center justify-center rounded-xl border p-1 text-center text-[11px] font-semibold leading-tight transition-all ${
                revealed.has(tile.id)
                  ? "border-emerald-600 bg-emerald-950/50 text-emerald-300"
                  : faceUp
                    ? "border-cyan-600 bg-slate-900 text-cyan-200"
                    : "border-slate-700 bg-slate-800 text-transparent hover:border-cyan-700"
              }`}
            >
              {faceUp ? tile.text : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
