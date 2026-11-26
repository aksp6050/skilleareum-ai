// Expands the authored content pools in seedData.ts into per-day rows for all
// 37 days in English and Spanish, seeds the badge catalog, the 20-tool
// catalog, and the demo learner. Run with: npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DAY_TOPICS, MCQ_POOLS, FACTS, MYTHS, EMOJIS, BATTLES,
  WORDS_L1, WORDS_L2, MATCHES, STORIES, FAILURES, TOOLS, BADGES,
} from "./seedData";

const db = new PrismaClient();
const DAYS = 37;
const LANGS = ["en", "es"] as const;

function weekOf(day: number): number {
  return day <= 7 ? 1 : day <= 14 ? 2 : day <= 21 ? 3 : day <= 28 ? 4 : 5;
}

// Deterministic cycling: pick `count` items from a pool, offset by day.
function pick<T>(pool: T[], day: number, count: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < count; i++) out.push(pool[(day * count + i) % pool.length]);
  return out;
}

async function main() {
  console.log("Seeding Skilleareum.AI database…");

  // Wipe content tables so the seed is repeatable.
  await db.$transaction([
    db.dailyContent.deleteMany(), db.assessment.deleteMany(), db.blog.deleteMany(),
    db.fact.deleteMany(), db.failureCase.deleteMany(), db.emojiGame.deleteMany(),
    db.mythQuestion.deleteMany(), db.toolMission.deleteMany(), db.toolArenaQuestion.deleteMany(),
    db.jumbledWord.deleteMany(), db.memoryCard.deleteMany(), db.perfectMatch.deleteMany(),
    db.tool.deleteMany(), db.badge.deleteMany(),
  ]);

  // Badges
  for (const b of BADGES) await db.badge.create({ data: b });
  console.log(`  badges: ${BADGES.length}`);

  // Tools
  for (const t of TOOLS) {
    await db.tool.create({
      data: { name: t.name, category: t.category, weeks: t.weeks, description: t.description, url: t.url },
    });
  }
  console.log(`  tools: ${TOOLS.length}`);

  for (const lang of LANGS) {
    const es = lang === "es";

    // Daily content (1 row per day)
    for (const d of DAY_TOPICS) {
      await db.dailyContent.create({
        data: {
          day: d.day,
          title: es ? d.titleEs : d.title,
          description: es ? d.descEs : d.desc,
          videoUrl: null,
          level: "foundational",
          language: lang,
        },
      });
    }

    // MCQ bank: the full week pool is available on each day of that week
    for (let day = 1; day <= DAYS; day++) {
      const pool = MCQ_POOLS[weekOf(day)];
      for (const m of pool) {
        await db.assessment.create({
          data: {
            day,
            question: es ? m.qEs : m.q,
            optionA: es ? m.oEs[0] : m.o[0],
            optionB: es ? m.oEs[1] : m.o[1],
            optionC: es ? m.oEs[2] : m.o[2],
            optionD: es ? m.oEs[3] : m.o[3],
            correctOption: ["A", "B", "C", "D"][m.c],
            topic: m.topic,
            language: lang,
          },
        });
      }
    }

    for (let day = 1; day <= DAYS; day++) {
      // Facts: 4 per day
      for (const f of pick(FACTS, day, 4)) {
        await db.fact.create({
          data: { day, title: es ? f.titleEs : f.title, body: es ? f.bodyEs : f.body, language: lang },
        });
      }

      // Myths: 5 per day
      for (const m of pick(MYTHS, day, 5)) {
        await db.mythQuestion.create({
          data: {
            day, statement: es ? m.statementEs : m.statement, isMyth: m.isMyth,
            explanation: es ? m.explanationEs : m.explanation, language: lang,
          },
        });
      }

      // Emoji decodes: 5 per day
      for (const e of pick(EMOJIS, day, 5)) {
        await db.emojiGame.create({
          data: {
            day, emojis: e.emojis,
            optionA: es ? e.oEs[0] : e.o[0], optionB: es ? e.oEs[1] : e.o[1],
            optionC: es ? e.oEs[2] : e.o[2], optionD: es ? e.oEs[3] : e.o[3],
            correctOption: ["A", "B", "C", "D"][e.c], language: lang,
          },
        });
      }

      // Tool arena battles: 5 per day
      let seq = 1;
      for (const b of pick(BATTLES, day, 5)) {
        await db.toolArenaQuestion.create({
          data: {
            day, seq: seq++, question: es ? b.questionEs : b.question,
            toolA: b.toolA, toolB: b.toolB, correctTool: b.correct,
            explanation: es ? b.explanationEs : b.explanation, language: lang,
          },
        });
      }

      // Jumbled words: 5 of each level per day
      for (const w of pick(WORDS_L1, day, 5)) {
        await db.jumbledWord.create({
          data: { day, level: 1, answer: es ? w.answerEs : w.answer, hint: es ? w.hintEs : w.hint, explanation: es ? w.hintEs : w.hint, language: lang },
        });
      }
      for (const w of pick(WORDS_L2, day, 5)) {
        await db.jumbledWord.create({
          data: { day, level: 2, answer: es ? w.answerEs : w.answer, hint: es ? w.hintEs : w.hint, explanation: es ? w.hintEs : w.hint, language: lang },
        });
      }

      // Concept match: 6 pairs per day
      for (const p of pick(MATCHES, day, 6)) {
        await db.perfectMatch.create({
          data: { day, term: es ? p.termEs : p.term, definition: es ? p.definitionEs : p.definition, language: lang },
        });
      }

      // Memory grid: 8 pairs per day (two cards each)
      for (const p of pick(MATCHES, day + 100, 8)) {
        const text = es ? p.termEs : p.term;
        await db.memoryCard.createMany({
          data: [
            { day, pairKey: p.term, text, language: lang },
            { day, pairKey: p.term, text, language: lang },
          ],
        });
      }

      // StoryLens: 1 story per day
      const s = STORIES[day % STORIES.length];
      const paras = es ? s.paragraphsEs : s.paragraphs;
      await db.blog.create({
        data: {
          day, title: es ? s.titleEs : s.title,
          bodyHtml: paras.map((p) => `<p>${p}</p>`).join("\n"),
          question: es ? s.qEs : s.q,
          optionA: es ? s.oEs[0] : s.o[0], optionB: es ? s.oEs[1] : s.o[1],
          optionC: es ? s.oEs[2] : s.o[2], optionD: es ? s.oEs[3] : s.o[3],
          correctOption: ["A", "B", "C", "D"][s.c], language: lang,
        },
      });

      // Failure files: 3 per day
      for (const f of pick(FAILURES, day, 3)) {
        await db.failureCase.create({
          data: {
            day, title: es ? f.titleEs : f.title, story: es ? f.storyEs : f.story,
            question: es ? f.qEs : f.q,
            optionA: es ? f.oEs[0] : f.o[0], optionB: es ? f.oEs[1] : f.o[1],
            optionC: es ? f.oEs[2] : f.o[2], optionD: es ? f.oEs[3] : f.o[3],
            correctOption: ["A", "B", "C", "D"][f.c], language: lang,
          },
        });
      }

      // Tool mission: 1 per day, tool chosen from this week's tools
      const weekTools = TOOLS.filter((t) => t.weeks.split(",").map(Number).includes(weekOf(day)));
      const tool = weekTools[day % Math.max(weekTools.length, 1)] ?? TOOLS[day % TOOLS.length];
      const wrongCats = TOOLS.filter((t) => t.name !== tool.name).map((t) => (es ? t.categoryEs : t.category));
      const opts = [es ? tool.categoryEs : tool.category, wrongCats[day % wrongCats.length], wrongCats[(day + 3) % wrongCats.length], wrongCats[(day + 6) % wrongCats.length]];
      await db.toolMission.create({
        data: {
          day,
          missionName: es ? `Misión: ${tool.name}` : `Mission: ${tool.name}`,
          toolToUse: tool.name,
          missionTask: es ? tool.missionTaskEs : tool.missionTask,
          toolLink: tool.url,
          question: es ? `¿Para qué sirve principalmente ${tool.name}?` : `What is ${tool.name} mainly used for?`,
          optionA: opts[0], optionB: opts[1], optionC: opts[2], optionD: opts[3],
          correctOption: "A",
          language: lang,
        },
      });
    }
    console.log(`  per-day content seeded (${lang})`);
  }

  // Demo learner: Juan Ramirez — Visual, Day 22, Accelerated, 4 badges, 1840 XP
  const demoPass = await bcrypt.hash("demo-learner", 10);
  const demo = await db.user.upsert({
    where: { email: "juan@demo.skilleareum.ai" },
    update: {},
    create: {
      email: "juan@demo.skilleareum.ai",
      password: demoPass,
      name: "Juan Ramirez",
      lang: "en",
      isDemo: true,
    },
  });
  await db.learnerProfile.upsert({
    where: { userId: demo.id },
    update: {},
    create: {
      userId: demo.id,
      varc: "V",
      csp: JSON.stringify({ analytical: 78, intuitive: 62, exploratory: 70, sequential: 55 }),
      aiKnowledgeScore: 72,
      archetype: "Visual-Analytical Explorer",
      programType: "genesis",
      currentDay: 22,
      currentWeek: 4,
      route: "accelerated",
      streak: 14,
      xp: 1840,
      weakAreas: JSON.stringify(["agentic architecture", "multi-agent coordination"]),
      traits: JSON.stringify({ curiosity: 82, persistence: 75, analytical: 78, creativity: 64, adaptability: 71 }),
      skills: JSON.stringify({ ml: 68, nlp: 55, vision: 61, tools: 72, ethics: 49 }),
      tourCompleted: true,
      publicId: "demo-juan",
    },
  });
  for (const badgeId of ["streak7", "speed", "visual", "mlfund"]) {
    await db.earnedBadge.upsert({
      where: { userId_badgeId: { userId: demo.id, badgeId } },
      update: {},
      create: { userId: demo.id, badgeId, seen: true, message: "Earned through consistent performance." },
    });
  }
  // Demo score history for analytics
  const existing = await db.submission.count({ where: { userId: demo.id } });
  if (existing === 0) {
    const scores = [72, 78, 81, 85, 87, 90, 84, 88, 92, 86, 89, 91, 85, 88, 90, 87, 93, 89, 91, 94, 90];
    for (let d = 1; d <= 21; d++) {
      await db.submission.create({
        data: {
          userId: demo.id, day: d, activity: "validation",
          correctCount: Math.round(scores[d - 1] / 10), total: 10,
          percentage: scores[d - 1], result: scores[d - 1] >= 70 ? "Passed" : "Failed",
          xpAwarded: 100,
        },
      });
    }
  }
  console.log("  demo learner: Juan Ramirez (day 22, accelerated)");

  const counts = await Promise.all([
    db.assessment.count(), db.fact.count(), db.mythQuestion.count(),
    db.emojiGame.count(), db.toolArenaQuestion.count(), db.jumbledWord.count(),
    db.perfectMatch.count(), db.memoryCard.count(), db.blog.count(),
    db.failureCase.count(), db.toolMission.count(),
  ]);
  console.log(
    `Done. assessments=${counts[0]} facts=${counts[1]} myths=${counts[2]} emojis=${counts[3]} battles=${counts[4]} words=${counts[5]} matches=${counts[6]} memory=${counts[7]} stories=${counts[8]} failures=${counts[9]} missions=${counts[10]}`
  );
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
