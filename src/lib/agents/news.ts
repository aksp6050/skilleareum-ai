// News & Intel Agent — owns the "news" section of the SuperMind bridge.
//
// Generates today's AI news digest with Claude (via the shared API key): four
// short stories about real-world developments in artificial intelligence,
// written fresh each day and cached globally in DailyNews so the model runs
// at most once per date+language no matter how many learners visit. Tool of
// the day still comes from the catalog mapped to the learner's current week.
import { db } from "@/lib/db";
import { weekOfDay, todayStr } from "@/lib/utils";
import { callClaude, parseJsonResponse } from "@/lib/anthropic";
import { smPublish } from "@/lib/supermind";

export type NewsItem = { headline: string; body: string };

function newsPrompt(lang: string, date: string): string {
  return `You are the Skilleareum.AI News Agent. Write today's AI news digest (date: ${date}) for adult beginners learning about artificial intelligence.

Rules:
- Exactly 4 news items about current real-world developments in AI: new models and assistants, AI tools at work, AI in healthcare/education/business, agentic AI, AI policy and safety.
- Each item: a punchy one-line headline plus a 2-3 sentence body in plain words (no jargon without a quick gloss).
- Ground every item in the kinds of developments actually happening in the AI industry. Do not invent specific product names, version numbers, statistics, or quotes you are not sure about — describe real trends and capabilities instead.
- Tone: informative and energizing, like a morning tech briefing.
- Language: ${lang === "es" ? "Spanish (Latin America). Respond ONLY in Spanish." : "English. Respond ONLY in English."}

Return ONLY valid JSON: {"items": [{"headline": "...", "body": "..."}, ...]}`;
}

// In-process locks so a burst of callers (heartbeat + page render firing at
// once when the day rolls over) share ONE Claude generation instead of each
// making a redundant ~15s call and racing on the unique index.
const inFlight = new Map<string, Promise<{ items: NewsItem[]; source: string }>>();

/** Get (or generate once) today's digest for a language. */
async function todaysDigest(userId: number, lang: string): Promise<{ items: NewsItem[]; source: string }> {
  const date = todayStr();
  const cached = await db.dailyNews.findUnique({
    where: { date_language: { date, language: lang } },
  });
  if (cached) {
    try {
      const items = JSON.parse(cached.items) as NewsItem[];
      if (items.length) return { items, source: cached.source };
    } catch {
      // fall through and regenerate
    }
  }

  const lockKey = `${date}:${lang}`;
  const existing = inFlight.get(lockKey);
  if (existing) return existing;

  const job = (async () => {
    const r = await callClaude({
      agent: "news",
      mockKey: "news-daily",
      tier: "fast",
      userId,
      system: newsPrompt(lang, date),
      user: { date, lang },
      maxTokens: 900,
      json: true,
    });
    const parsed = parseJsonResponse<{ items: NewsItem[] }>(r.text);
    const items = (parsed.items ?? []).filter((i) => i.headline && i.body).slice(0, 4);
    if (!items.length) throw new Error("news agent returned no items");

    // Upsert so a row created by a concurrent process (other lang/instance)
    // never throws — today's digest is written once and reused by everyone.
    await db.dailyNews
      .upsert({
        where: { date_language: { date, language: lang } },
        create: { date, language: lang, items: JSON.stringify(items), source: r.source },
        update: { items: JSON.stringify(items), source: r.source },
      })
      .catch(() => {});

    return { items, source: r.source };
  })();

  inFlight.set(lockKey, job);
  try {
    return await job;
  } finally {
    inFlight.delete(lockKey);
  }
}

export async function runNewsAgent(userId: number) {
  const user = (await db.user.findUnique({ where: { id: userId }, include: { profile: true } }))!;
  const lang = user.lang === "es" ? "es" : "en";
  const day = user.profile?.currentDay ?? 1;
  const week = weekOfDay(day);

  const { items, source } = await todaysDigest(userId, lang);
  const lead = items[0];

  const tools = await db.tool.findMany();
  const weekTools = tools.filter((t) => t.weeks.split(",").map(Number).includes(week));
  const tool = weekTools[day % Math.max(weekTools.length, 1)] ?? tools[day % tools.length];

  const result = {
    headline: lead.headline,
    body: lead.body,
    items,
    date: todayStr(),
    toolName: tool.name,
    toolDescription: tool.description,
    toolWeek: week,
    __source: source,
  };

  // Publish today's intel to the SuperMind for the other agents (Mentor chat
  // references the day's news; the dashboard right panel reads it too).
  await smPublish(userId, "news", {
    date: result.date,
    headline: lead.headline,
    items,
    toolOfDay: { name: tool.name, description: tool.description },
  });

  return result;
}
