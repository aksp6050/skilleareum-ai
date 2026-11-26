"use client";

// Common wrapper for all 13 activities: header with XP + sound toggle,
// how-to-play modal (first open per activity), quit confirmation,
// submit-to-server, completion / failure screens, badge celebrations,
// and the day-complete confetti moment.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { Volume2, VolumeX, X } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import { ACTIVITY_BY_KEY, ACTIVITIES } from "@/lib/activities";
import { sfx, soundEnabled, setSoundEnabled } from "@/lib/sound";
import type { StringKey } from "@/lib/i18n";

export type GameResult = {
  correctCount: number;
  total: number;
  tool?: string;
  tools?: string[];
  answers?: unknown;
};

type SubmitResponse = {
  passed: boolean;
  percentage: number;
  xpAwarded: number;
  allDone: boolean;
  doneCount: number;
  newBadges: { id: string; name: string; nameEs: string; icon: string; xp: number }[];
};

const HOW_KEY: Record<string, StringKey> = {
  flashlearn: "howFlashlearn", rapidfire: "howRapidfire", wordforge: "howWordforge",
  scramble: "howScramble", conceptmatch: "howConceptmatch", memorygrid: "howMemorygrid",
  insightvault: "howInsightvault", symboldecode: "howSymboldecode", storylens: "howStorylens",
  toolmissions: "howToolmissions", mythbreaker: "howMythbreaker", failurefiles: "howFailurefiles",
  toolarena: "howToolarena",
};

export function ActivityShell({
  activityKey,
  children,
}: {
  activityKey: string;
  children: (finish: (r: GameResult) => void) => React.ReactNode;
}) {
  const { t, lang } = useT();
  const router = useRouter();
  const def = ACTIVITY_BY_KEY[activityKey];
  const [phase, setPhase] = useState<"howto" | "playing" | "submitting" | "result" | "error">("howto");
  const [result, setResult] = useState<SubmitResponse | null>(null);
  const [showQuit, setShowQuit] = useState(false);
  const [sound, setSound] = useState(true);
  const [gameNonce, setGameNonce] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    setSound(soundEnabled());
    // Skip the how-to modal if this activity was played before.
    if (localStorage.getItem(`skill-howto-${activityKey}`)) {
      setPhase("playing");
      startRef.current = Date.now();
    }
    localStorage.setItem("skill-inprogress", activityKey);
  }, [activityKey]);

  function startPlaying() {
    localStorage.setItem(`skill-howto-${activityKey}`, "1");
    startRef.current = Date.now();
    setPhase("playing");
  }

  async function finish(r: GameResult) {
    setPhase("submitting");
    try {
      const res = await fetch("/api/activity/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity: activityKey,
          correctCount: r.correctCount,
          total: r.total,
          durationSec: Math.round((Date.now() - startRef.current) / 1000),
          tool: r.tool,
          tools: r.tools,
          answers: r.answers,
        }),
      });
      if (!res.ok) throw new Error("submit failed");
      const data: SubmitResponse = await res.json();
      setResult(data);
      localStorage.removeItem("skill-inprogress");
      setPhase("result");
      if (data.passed) {
        sfx.win();
        if (data.allDone) confetti({ particleCount: 180, spread: 90 });
        else if (data.newBadges.length) confetti({ particleCount: 100, spread: 70 });
      } else {
        sfx.wrong();
      }
      router.refresh(); // refresh HUD numbers
    } catch {
      setPhase("error");
    }
  }

  const name = t(def.nameKey);

  return (
    <div className="mx-auto max-w-2xl">
      {/* header */}
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden>{def.emoji}</span>
          <div>
            <h1 className="font-bold leading-tight">{name}</h1>
            <p className="text-xs text-yellow-300">+{def.xp} XP</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const next = !sound;
              setSound(next);
              setSoundEnabled(next);
            }}
            aria-label={sound ? t("soundOn") : t("soundOff")}
            title={sound ? t("soundOn") : t("soundOff")}
            className="compact rounded-lg p-2 text-slate-400 hover:text-white"
          >
            {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
          <button
            onClick={() => (phase === "playing" ? setShowQuit(true) : router.push("/my-journey"))}
            aria-label={t("quit")}
            title={t("quit")}
            className="compact rounded-lg p-2 text-slate-400 hover:text-rose-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* how to play */}
      {phase === "howto" && (
        <div className="panel flex flex-col items-center gap-4 p-8 text-center">
          <Mascot size={90} state="talking" />
          <h2 className="text-xl font-bold">{t("howToPlay")}</h2>
          <p className="text-slate-300">{t(HOW_KEY[activityKey])}</p>
          <p className="text-xs text-slate-500" title={t("whyAmIDoing")}>💡 {t(def.whyKey)}</p>
          <button
            onClick={startPlaying}
            className="btn rounded-full bg-cyan-500 px-10 py-3 text-lg font-bold text-slate-950 hover:bg-cyan-400"
          >
            {t("start")}
          </button>
        </div>
      )}

      {/* the game */}
      {phase === "playing" && <div key={gameNonce}>{children(finish)}</div>}

      {phase === "submitting" && (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <Mascot size={80} state="talking" />
          <p className="text-slate-300">{t("loading")}</p>
        </div>
      )}

      {phase === "error" && (
        <div className="panel flex flex-col items-center gap-4 p-8 text-center">
          <Mascot size={80} />
          <p className="text-slate-300">{t("ariaHiccup")}</p>
          <button
            onClick={() => setPhase("playing")}
            className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400"
          >
            {t("retry")}
          </button>
        </div>
      )}

      {/* result */}
      {phase === "result" && result && (
        <div className="panel flex flex-col items-center gap-4 p-8 text-center">
          <Mascot size={110} state={result.passed ? "celebrating" : "talking"} />
          <h2 className="text-2xl font-bold">{result.passed ? t("passed") : t("notPassed")}</h2>
          <p className="text-4xl font-extrabold text-emerald-400">{result.percentage}%</p>
          {result.passed && result.xpAwarded > 0 && (
            <p className="font-bold text-yellow-300">+{result.xpAwarded} {t("xpEarned")}</p>
          )}

          {result.newBadges.map((b) => (
            <div key={b.id} className="panel tile-accelerated flex items-center gap-3 p-3">
              <span className="text-3xl" aria-hidden>{b.icon}</span>
              <div className="text-left">
                <p className="text-sm font-bold text-yellow-300">{t("newBadge")}</p>
                <p className="text-sm">{lang === "es" ? b.nameEs : b.name} · +{b.xp} XP</p>
              </div>
            </div>
          ))}

          {result.passed && result.allDone ? (
            <>
              <p className="text-emerald-300">{t("dayCompleteSub")}</p>
              <Link
                href="/ai-assessment"
                className="btn rounded-full bg-emerald-500 px-8 py-3 font-bold text-slate-950 hover:bg-emerald-400"
              >
                {t("startValidation")}
              </Link>
            </>
          ) : result.passed ? (
            <Link
              href="/my-journey"
              className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {t("nextActivity")}
            </Link>
          ) : (
            <button
              onClick={() => {
                setGameNonce((n) => n + 1);
                startRef.current = Date.now();
                setPhase("playing");
              }}
              className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400"
            >
              {t("restart")}
            </button>
          )}
          <Link href="/my-journey" className="text-sm text-slate-400 hover:text-white">
            {t("backToDay")}
          </Link>
        </div>
      )}

      {/* quit confirm */}
      {showQuit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true">
          <div className="panel flex max-w-sm flex-col items-center gap-4 p-6 text-center">
            <Mascot size={64} />
            <p className="text-slate-200">{t("quitWarning")}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowQuit(false)}
                className="btn rounded-full bg-cyan-500 px-6 py-2 font-bold text-slate-950 hover:bg-cyan-400"
              >
                {t("stay")}
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("skill-inprogress");
                  router.push("/my-journey");
                }}
                className="btn rounded-full border border-rose-700 px-6 py-2 font-semibold text-rose-300 hover:bg-rose-950"
              >
                {t("leave")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
