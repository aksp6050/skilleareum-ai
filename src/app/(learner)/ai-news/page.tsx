// AI News — today's Claude-generated digest + Tool of the Day from the News
// Agent. The digest is generated once per day (cached in DailyNews) and the
// agent publishes it to the SuperMind bridge for the mentor and dashboard.
import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { runNewsAgent } from "@/lib/agents/news";
import { AiNewsView } from "@/components/cockpit/AiNewsView";

export default async function AiNewsPage() {
  const { userId, user } = await requireLearner();

  // News Agent runs silently: returns today's digest + tool of the day.
  const today = await runNewsAgent(userId).catch(() => null);

  const tools = await db.tool.findMany({ orderBy: { id: "asc" } });
  const lang = user.lang === "es" ? "es" : "en";

  return (
    <AiNewsView
      lang={lang}
      today={today}
      tools={tools.map((t) => ({ name: t.name, category: t.category, description: t.description, url: t.url, weeks: t.weeks }))}
    />
  );
}
