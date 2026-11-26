// Server-side content loader: builds the props payload for each of the 13
// activities for a given day + language. Options are shuffled here so the
// client never knows the seeded answer position.
import { db } from "./db";
import { shuffle } from "./utils";

export type Mcq = { prompt: string; options: string[]; correct: number; explanation?: string; emoji?: string };

function toMcq(row: {
  question: string; optionA: string; optionB: string; optionC: string; optionD: string; correctOption: string;
}, extra?: { explanation?: string; emoji?: string }): Mcq {
  const opts = [
    { text: row.optionA, correct: row.correctOption === "A" },
    { text: row.optionB, correct: row.correctOption === "B" },
    { text: row.optionC, correct: row.correctOption === "C" },
    { text: row.optionD, correct: row.correctOption === "D" },
  ];
  const shuffled = shuffle(opts);
  return {
    prompt: row.question,
    options: shuffled.map((o) => o.text),
    correct: shuffled.findIndex((o) => o.correct),
    ...extra,
  };
}

function distinctBy<T>(rows: T[], keyFn: (r: T) => string): T[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const k = keyFn(r);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadActivityContent(key: string, day: number, lang: string): Promise<any> {
  const where = { day, language: lang };

  switch (key) {
    case "flashlearn": {
      const [content, qs] = await Promise.all([
        db.dailyContent.findFirst({ where }),
        db.assessment.findMany({ where }),
      ]);
      const q = shuffle(distinctBy(qs, (r) => r.question))[0];
      return {
        title: content?.title ?? "",
        description: content?.description ?? "",
        videoUrl: content?.videoUrl ?? null,
        question: q ? toMcq(q) : null,
      };
    }
    case "rapidfire": {
      const qs = await db.assessment.findMany({ where });
      return { questions: shuffle(distinctBy(qs, (r) => r.question)).slice(0, 15).map((q) => toMcq(q)) };
    }
    case "wordforge": {
      const words = await db.jumbledWord.findMany({ where: { ...where, level: 1 } });
      return {
        words: shuffle(distinctBy(words, (w) => w.answer)).slice(0, 5)
          .map((w) => ({ answer: w.answer.toUpperCase(), hint: w.hint })),
      };
    }
    case "scramble": {
      const words = await db.jumbledWord.findMany({ where: { ...where, level: 2 } });
      return {
        words: shuffle(distinctBy(words, (w) => w.answer)).slice(0, 5)
          .map((w) => ({ answer: w.answer.toUpperCase(), hint: w.hint })),
      };
    }
    case "conceptmatch": {
      const pairs = await db.perfectMatch.findMany({ where });
      return {
        pairs: shuffle(distinctBy(pairs, (p) => p.term)).slice(0, 6)
          .map((p) => ({ term: p.term, definition: p.definition })),
      };
    }
    case "memorygrid": {
      const cards = await db.memoryCard.findMany({ where });
      const keys = shuffle([...new Set(cards.map((c) => c.pairKey))]).slice(0, 8);
      const byKey = new Map(cards.map((c) => [c.pairKey, c.text]));
      return { pairs: keys.map((k) => ({ key: k, text: byKey.get(k) ?? k })) };
    }
    case "insightvault": {
      const [facts, qs] = await Promise.all([
        db.fact.findMany({ where }),
        db.assessment.findMany({ where }),
      ]);
      return {
        facts: distinctBy(facts, (f) => f.title).slice(0, 4).map((f) => ({ title: f.title, body: f.body })),
        questions: shuffle(distinctBy(qs, (r) => r.question)).slice(0, 5).map((q) => toMcq(q)),
      };
    }
    case "symboldecode": {
      const games = await db.emojiGame.findMany({ where });
      return {
        questions: shuffle(distinctBy(games, (g) => g.emojis)).slice(0, 5)
          .map((g) => toMcq({ question: "", ...g }, { emoji: g.emojis })),
      };
    }
    case "storylens": {
      const blog = await db.blog.findFirst({ where });
      if (!blog) return { story: null };
      return {
        story: { title: blog.title, bodyHtml: blog.bodyHtml },
        question: toMcq(blog),
      };
    }
    case "toolmissions": {
      const mission = await db.toolMission.findFirst({ where });
      if (!mission) return { mission: null };
      return {
        mission: {
          name: mission.missionName,
          tool: mission.toolToUse,
          task: mission.missionTask,
          link: mission.toolLink,
        },
        question: toMcq(mission),
      };
    }
    case "mythbreaker": {
      const myths = await db.mythQuestion.findMany({ where });
      return {
        questions: shuffle(distinctBy(myths, (m) => m.statement)).slice(0, 5)
          .map((m) => ({ statement: m.statement, isMyth: m.isMyth, explanation: m.explanation })),
      };
    }
    case "failurefiles": {
      const cases = await db.failureCase.findMany({ where });
      return {
        cases: distinctBy(cases, (c) => c.title).slice(0, 3).map((c) => ({
          title: c.title,
          story: c.story,
          question: toMcq(c),
        })),
      };
    }
    case "toolarena": {
      const battles = await db.toolArenaQuestion.findMany({ where, orderBy: { seq: "asc" } });
      return {
        battles: distinctBy(battles, (b) => b.question).slice(0, 5).map((b) => ({
          question: b.question,
          toolA: b.toolA,
          toolB: b.toolB,
          correct: b.correctTool as "A" | "B",
          explanation: b.explanation,
        })),
      };
    }
    default:
      return null;
  }
}
