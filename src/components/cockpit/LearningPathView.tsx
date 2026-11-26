"use client";

import { useT } from "@/components/LanguageProvider";
import { JourneyMap } from "./JourneyMap";

export function LearningPathView(props: {
  currentDay: number;
  scores: Record<number, number>;
  mutations: Record<string, string>;
}) {
  const { t } = useT();
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{t("navLearningPath")}</h1>
        <p className="text-sm text-slate-400">{t("routeGloss")}</p>
      </header>
      <JourneyMap full currentDay={props.currentDay} scores={props.scores} mutations={props.mutations} />
    </div>
  );
}
