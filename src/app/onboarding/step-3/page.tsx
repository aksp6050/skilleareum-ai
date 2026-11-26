"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LanguageProvider";
import { QuizFlow, type QuizQuestion } from "@/components/onboarding/QuizFlow";
import { Mascot } from "@/components/mascot/Mascot";

type ApiQuestion = QuizQuestion & { correct: number };

export default function Step3() {
  const { t, lang } = useT();
  const router = useRouter();
  const [questions, setQuestions] = useState<ApiQuestion[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem("ob-csp")) {
      router.replace("/onboarding/step-1");
      return;
    }
    fetch(`/api/onboarding/questions?lang=${lang}`)
      .then((r) => r.json())
      .then((d) => setQuestions(d.questions))
      .catch(() => setError(true));
  }, [router, lang]);

  async function onDone(answers: number[]) {
    if (!questions) return;
    setGenerating(true);
    const correct = answers.filter((a, i) => a === questions[i].correct).length;
    const scorePct = (correct / questions.length) * 100;
    const vark = JSON.parse(sessionStorage.getItem("ob-vark") ?? "{}");
    const csp = JSON.parse(sessionStorage.getItem("ob-csp") ?? "{}");

    const [res] = await Promise.all([
      fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vark, csp, scorePct }),
      }),
      new Promise((r) => setTimeout(r, 3000)), // let the "building your path" moment land
    ]);

    if (res.ok) {
      sessionStorage.removeItem("ob-vark");
      sessionStorage.removeItem("ob-csp");
      router.push("/dashboard");
    } else {
      setError(true);
      setGenerating(false);
    }
  }

  if (generating) {
    return (
      <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <Mascot size={120} state="celebrating" />
        <h1 className="text-2xl font-bold">{t("obGenerating")}</h1>
        <p className="text-slate-300">{t("obGeneratingSub")}</p>
        <div className="w-full space-y-3" aria-hidden>
          <div className="shimmer h-6 w-full rounded-lg" />
          <div className="shimmer h-6 w-4/5 rounded-lg" />
          <div className="shimmer h-6 w-3/5 rounded-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel flex w-full max-w-xl flex-col items-center gap-4 p-8 text-center">
        <Mascot size={90} />
        <p className="text-slate-300">{t("ariaHiccup")}</p>
        <button
          onClick={() => location.reload()}
          className="btn rounded-full bg-cyan-500 px-8 py-3 font-bold text-slate-950 hover:bg-cyan-400"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="flex w-full max-w-xl flex-col items-center gap-4 text-center">
        <Mascot size={90} state="talking" />
        <p className="text-slate-300">{t("loading")}</p>
      </div>
    );
  }

  return <QuizFlow title={t("obStep3Title")} gloss={t("obStep3Gloss")} questions={questions} onDone={onDone} />;
}
