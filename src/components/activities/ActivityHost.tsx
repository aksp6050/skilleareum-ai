"use client";

// Routes each activity key to its game component inside the common shell.
import { useT } from "@/components/LanguageProvider";
import { ActivityShell, type GameResult } from "./ActivityShell";
import { TimedMcq, type McqItem } from "./TimedMcq";
import { WordTap } from "./WordTap";
import { ConceptMatch, MemoryGrid } from "./MatchGames";
import { FlashLearn, InsightVault, StoryLens, ToolMission, FailureFiles } from "./ContentGames";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ActivityHost({ activityKey, content }: { activityKey: string; content: any; day: number }) {
  const { t } = useT();

  function game(finish: (r: GameResult) => void): React.ReactNode {
    switch (activityKey) {
      case "flashlearn":
        return (
          <FlashLearn
            title={content.title}
            description={content.description}
            videoUrl={content.videoUrl}
            question={content.question}
            onDone={(c, total) => finish({ correctCount: c, total })}
          />
        );
      case "rapidfire":
        return (
          <TimedMcq
            questions={content.questions}
            secondsPer={10}
            onDone={(c, picks) => finish({ correctCount: c, total: content.questions.length, answers: picks })}
          />
        );
      case "wordforge":
        return (
          <WordTap
            words={content.words}
            progressive
            showHint
            onDone={(c, total) => finish({ correctCount: c, total })}
          />
        );
      case "scramble":
        return (
          <WordTap
            words={content.words}
            progressive={false}
            showHint={false}
            onDone={(c, total) => finish({ correctCount: c, total })}
          />
        );
      case "conceptmatch":
        return <ConceptMatch pairs={content.pairs} onDone={(c, total) => finish({ correctCount: c, total })} />;
      case "memorygrid":
        return <MemoryGrid pairs={content.pairs} onDone={(c, total) => finish({ correctCount: c, total })} />;
      case "insightvault":
        return (
          <InsightVault
            facts={content.facts}
            questions={content.questions}
            onDone={(c, total) => finish({ correctCount: c, total })}
          />
        );
      case "symboldecode":
        return (
          <TimedMcq
            questions={content.questions}
            secondsPer={15}
            onDone={(c, picks) => finish({ correctCount: c, total: content.questions.length, answers: picks })}
          />
        );
      case "storylens":
        return (
          <StoryLens
            story={content.story}
            question={content.question}
            onDone={(c, total) => finish({ correctCount: c, total })}
          />
        );
      case "toolmissions":
        return (
          <ToolMission
            mission={content.mission}
            question={content.question}
            onDone={(c, total) => finish({ correctCount: c, total, tool: content.mission.tool })}
          />
        );
      case "mythbreaker": {
        const questions: McqItem[] = content.questions.map(
          (m: { statement: string; isMyth: boolean; explanation: string }) => ({
            prompt: m.statement,
            options: [t("mythLabel"), t("trueLabel")],
            correct: m.isMyth ? 0 : 1,
            explanation: m.explanation,
          })
        );
        return (
          <TimedMcq
            questions={questions}
            secondsPer={10}
            showExplanation
            bigOptions
            onDone={(c, picks) => finish({ correctCount: c, total: questions.length, answers: picks })}
          />
        );
      }
      case "failurefiles":
        return <FailureFiles cases={content.cases} onDone={(c, total) => finish({ correctCount: c, total })} />;
      case "toolarena": {
        const battles = content.battles as {
          question: string; toolA: string; toolB: string; correct: "A" | "B"; explanation: string;
        }[];
        const questions: McqItem[] = battles.map((b) => ({
          prompt: b.question,
          options: [b.toolA, b.toolB],
          correct: b.correct === "A" ? 0 : 1,
          explanation: b.explanation,
        }));
        return (
          <TimedMcq
            questions={questions}
            secondsPer={15}
            showExplanation
            bigOptions
            onDone={(c, picks) => {
              const pickedTools = picks
                .map((p, i) => (p === 0 ? battles[i].toolA : p === 1 ? battles[i].toolB : null))
                .filter((x): x is string => !!x);
              finish({ correctCount: c, total: questions.length, tools: [...new Set(pickedTools)], answers: picks });
            }}
          />
        );
      }
      default:
        return null;
    }
  }

  return <ActivityShell activityKey={activityKey}>{(finish) => game(finish)}</ActivityShell>;
}
