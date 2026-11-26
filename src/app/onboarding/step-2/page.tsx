"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LanguageProvider";
import { QuizFlow } from "@/components/onboarding/QuizFlow";
import { CSP_QUESTIONS } from "@/lib/onboarding";

export default function Step2() {
  const { t, lang } = useT();
  const router = useRouter();
  const es = lang === "es";

  // Must have completed step 1 in this browser session.
  useEffect(() => {
    if (!sessionStorage.getItem("ob-vark")) router.replace("/onboarding/step-1");
  }, [router]);

  const questions = CSP_QUESTIONS.map((q) => ({
    q: es ? q.qEs : q.q,
    options: q.options.map((o) => (es ? o.labelEs : o.label)),
  }));

  function onDone(answers: number[]) {
    const tally: Record<string, number> = { analytical: 0, intuitive: 0, exploratory: 0, sequential: 0 };
    answers.forEach((a, i) => {
      tally[CSP_QUESTIONS[i].options[a].maps]++;
    });
    sessionStorage.setItem("ob-csp", JSON.stringify(tally));
    router.push("/onboarding/step-3");
  }

  return <QuizFlow title={t("obStep2Title")} gloss={t("obStep2Gloss")} questions={questions} onDone={onDone} />;
}
