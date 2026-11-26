"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/components/LanguageProvider";
import { QuizFlow } from "@/components/onboarding/QuizFlow";
import { VARK_QUESTIONS } from "@/lib/onboarding";

export default function Step1() {
  const { t, lang } = useT();
  const router = useRouter();
  const es = lang === "es";

  const questions = VARK_QUESTIONS.map((q) => ({
    q: es ? q.qEs : q.q,
    options: q.options.map((o) => (es ? o.labelEs : o.label)),
  }));

  function onDone(answers: number[]) {
    const tally: Record<string, number> = { V: 0, A: 0, R: 0, K: 0 };
    answers.forEach((a, i) => {
      tally[VARK_QUESTIONS[i].options[a].maps]++;
    });
    sessionStorage.setItem("ob-vark", JSON.stringify(tally));
    router.push("/onboarding/step-2");
  }

  return (
    <QuizFlow
      title={t("obStep1Title")}
      gloss={t("obStep1Gloss")}
      intro={{ heading: t("obWelcomeTitle"), body: t("obWelcomeBody") }}
      questions={questions}
      onDone={onDone}
    />
  );
}
