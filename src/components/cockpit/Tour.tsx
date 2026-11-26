"use client";

// First-visit guided tour: CSS spotlight over key dashboard elements.
import { useCallback, useEffect, useState } from "react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import type { StringKey } from "@/lib/i18n";

const STEPS: { textKey: StringKey; target: string | null }[] = [
  { textKey: "tour1", target: null },
  { textKey: "tour2", target: "[data-tour='activities']" },
  { textKey: "tour3", target: "[data-tour='journey']" },
  { textKey: "tour4", target: "[data-tour='radar']" },
  { textKey: "tour5", target: "[data-tour='langtoggle']" },
  { textKey: "tour6", target: "[data-tour='activities']" },
];

export function Tour({ onFinish }: { onFinish: () => void }) {
  const { t } = useT();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const measure = useCallback((s: number) => {
    const sel = STEPS[s].target;
    if (!sel) {
      setRect(null);
      return;
    }
    const el = document.querySelector(sel);
    if (el) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      // wait for the scroll to settle before measuring
      setTimeout(() => setRect(el.getBoundingClientRect()), 380);
    } else {
      setRect(null);
    }
  }, []);

  useEffect(() => {
    measure(step);
  }, [step, measure]);

  function next() {
    if (step + 1 < STEPS.length) setStep(step + 1);
    else onFinish();
  }

  const last = step === STEPS.length - 1;

  return (
    <div className="tour-overlay" role="dialog" aria-modal="true" aria-label="Tour">
      {rect ? (
        <div
          className="tour-spot"
          style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }}
        />
      ) : (
        <div className="absolute inset-0 bg-slate-950/80" />
      )}
      <div className="absolute bottom-6 left-1/2 w-[92%] max-w-md -translate-x-1/2">
        <div className="panel flex items-start gap-3 p-4 shadow-2xl">
          <Mascot size={56} state="talking" />
          <div className="flex-1">
            <p className="mb-3 text-sm text-slate-200">{t(STEPS[step].textKey)}</p>
            <div className="flex items-center justify-between gap-2 compact">
              <button onClick={onFinish} className="text-xs text-slate-500 hover:text-slate-300">
                {t("tourSkip")}
              </button>
              <button
                onClick={next}
                className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400"
              >
                {last ? t("tourDone") : t("tourNext")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
