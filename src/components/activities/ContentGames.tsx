"use client";

// Content-driven activities: FlashLearn (concept card + 1 MCQ), Insight Vault
// (4 facts + quiz), StoryLens (read-to-unlock story + MCQ), Tool Missions
// (real tool task + MCQ) and Failure Files (timed reading + MCQ per story).
import { useEffect, useRef, useState } from "react";
import { ExternalLink, Volume2, Square } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { TimedMcq, type McqItem } from "./TimedMcq";

// ---- AI FlashLearn ----
export function FlashLearn({
  title,
  description,
  videoUrl,
  question,
  onDone,
}: {
  title: string;
  description: string;
  videoUrl: string | null;
  question: McqItem | null;
  onDone: (correct: number, total: number) => void;
}) {
  const { t } = useT();
  const [slide, setSlide] = useState(0);
  const [unlocked, setUnlocked] = useState(false);

  const slides = [title, ...description.split(". ").reduce<string[]>((acc, s, i) => {
    const bucket = Math.floor(i / 2);
    acc[bucket] = acc[bucket] ? `${acc[bucket]}. ${s}` : s;
    return acc;
  }, [])];

  // auto-advance "video-style" card every 7 seconds
  useEffect(() => {
    if (unlocked) return;
    if (slide >= slides.length - 1) {
      const id = setTimeout(() => setUnlocked(true), 2500);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setSlide(slide + 1), 7000);
    return () => clearTimeout(id);
  }, [slide, slides.length, unlocked]);

  if (!unlocked) {
    return (
      <div className="panel space-y-4 p-6">
        {videoUrl ? (
          <iframe
            src={videoUrl}
            title={title}
            className="aspect-video w-full rounded-xl"
            allow="autoplay; encrypted-media"
          />
        ) : (
          <div className="hero-gradient flex aspect-video flex-col items-center justify-center rounded-xl p-6 text-center">
            <p className="text-2xl font-bold">{slides[slide]}</p>
          </div>
        )}
        <div className="flex gap-1" aria-hidden>
          {slides.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= slide ? "bg-cyan-500" : "bg-slate-800"}`} />
          ))}
        </div>
        <p className="text-center text-xs text-slate-500">{t("watchToUnlock")}</p>
      </div>
    );
  }

  if (!question) {
    onDone(1, 1);
    return null;
  }

  return <TimedMcq questions={[question]} onDone={(c) => onDone(c, 1)} />;
}

// ---- AI Insight Vault ----
export function InsightVault({
  facts,
  questions,
  onDone,
}: {
  facts: { title: string; body: string }[];
  questions: McqItem[];
  onDone: (correct: number, total: number) => void;
}) {
  const { t } = useT();
  const [read, setRead] = useState<Set<number>>(new Set());
  const [quiz, setQuiz] = useState(false);

  if (quiz) return <TimedMcq questions={questions} onDone={(c) => onDone(c, questions.length)} />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-400">
        {t("factOf", { n: read.size, total: facts.length })}
      </p>
      {facts.map((f, i) => (
        <details
          key={i}
          className="panel p-4"
          onToggle={(e) => {
            if ((e.target as HTMLDetailsElement).open) {
              setRead((r) => new Set(r).add(i));
            }
          }}
        >
          <summary className="cursor-pointer font-semibold text-cyan-200">
            {read.has(i) ? "✅" : "💎"} {f.title}
          </summary>
          <p className="mt-2 text-sm text-slate-300">{f.body}</p>
        </details>
      ))}
      <button
        onClick={() => setQuiz(true)}
        disabled={read.size < facts.length}
        className="btn w-full rounded-full bg-cyan-500 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
      >
        {read.size < facts.length ? t("readToUnlock") : t("continue")}
      </button>
    </div>
  );
}

// ---- AI StoryLens ----
export function StoryLens({
  story,
  question,
  onDone,
}: {
  story: { title: string; bodyHtml: string };
  question: McqItem;
  onDone: (correct: number, total: number) => void;
}) {
  const { t } = useT();
  const [unlocked, setUnlocked] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // unlock the question only after the reader scrolls to the end
  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setUnlocked(true);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function toggleNarration() {
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = story.bodyHtml.replace(/<[^>]+>/g, " ");
    const utter = new SpeechSynthesisUtterance(text);
    utter.onend = () => setSpeaking(false);
    speechSynthesis.speak(utter);
    setSpeaking(true);
  }

  useEffect(() => () => speechSynthesis.cancel(), []);

  if (quiz) return <TimedMcq questions={[question]} onDone={(c) => onDone(c, 1)} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{story.title}</h2>
        <button
          onClick={toggleNarration}
          aria-label={speaking ? t("soundOff") : t("soundOn")}
          className="compact flex items-center gap-1 rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-600"
        >
          {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />} 🎧
        </button>
      </div>
      <div
        className="panel prose-sm space-y-3 p-5 leading-relaxed text-slate-300 [&_p]:mb-3"
        dangerouslySetInnerHTML={{ __html: story.bodyHtml }}
      />
      <div ref={endRef} className="h-1" aria-hidden />
      <button
        onClick={() => setQuiz(true)}
        disabled={!unlocked}
        className="btn w-full rounded-full bg-cyan-500 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
      >
        {unlocked ? t("continue") : t("readToUnlock")}
      </button>
    </div>
  );
}

// ---- AI Tool Missions ----
export function ToolMission({
  mission,
  question,
  onDone,
}: {
  mission: { name: string; tool: string; task: string; link: string };
  question: McqItem;
  onDone: (correct: number, total: number) => void;
}) {
  const { t } = useT();
  const [visited, setVisited] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  if (confirmed) return <TimedMcq questions={[question]} onDone={(c) => onDone(c, 1)} />;

  return (
    <div className="panel space-y-4 p-6">
      <h2 className="text-xl font-bold">{mission.name}</h2>
      <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400">{mission.tool}</p>
      <div>
        <h3 className="mb-1 text-sm font-bold text-slate-400">{t("missionBrief")}</h3>
        <p className="text-slate-200">{mission.task}</p>
      </div>
      <a
        href={mission.link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setVisited(true)}
        className="btn flex items-center justify-center gap-2 rounded-full bg-cyan-500 py-3 font-bold text-slate-950 hover:bg-cyan-400"
      >
        <ExternalLink className="h-5 w-5" aria-hidden /> {t("openTool")}
      </a>
      <button
        onClick={() => setConfirmed(true)}
        disabled={!visited}
        className="btn w-full rounded-full border border-emerald-700 py-3 font-bold text-emerald-300 hover:bg-emerald-950 disabled:opacity-40"
      >
        ✅ {t("iDidIt")}
      </button>
    </div>
  );
}

// ---- AI Failure Files ----
const READ_SECONDS = 15;

export function FailureFiles({
  cases,
  onDone,
}: {
  cases: { title: string; story: string; question: McqItem }[];
  onDone: (correct: number, total: number) => void;
}) {
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const [readLeft, setReadLeft] = useState(READ_SECONDS);
  const [quiz, setQuiz] = useState(false);
  const correctRef = useRef(0);

  useEffect(() => {
    if (quiz || readLeft <= 0) return;
    const id = setTimeout(() => setReadLeft(readLeft - 1), 1000);
    return () => clearTimeout(id);
  }, [readLeft, quiz]);

  const c = cases[idx];

  function onQuizDone(correct: number) {
    correctRef.current += correct;
    if (idx + 1 < cases.length) {
      setIdx(idx + 1);
      setReadLeft(READ_SECONDS);
      setQuiz(false);
    } else {
      onDone(correctRef.current, cases.length);
    }
  }

  if (quiz) return <TimedMcq key={idx} questions={[c.question]} onDone={onQuizDone} />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">{t("storyOf", { n: idx + 1, total: cases.length })}</p>
      <div className="panel space-y-3 p-5">
        <h2 className="text-lg font-bold">🗂️ {c.title}</h2>
        <p className="leading-relaxed text-slate-300">{c.story}</p>
      </div>
      <button
        onClick={() => setQuiz(true)}
        disabled={readLeft > 0}
        className="btn w-full rounded-full bg-cyan-500 py-3 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
      >
        {readLeft > 0 ? `${t("readToUnlock")} (${readLeft}s)` : t("continue")}
      </button>
    </div>
  );
}
