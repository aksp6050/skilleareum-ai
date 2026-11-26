import { db } from "@/lib/db";
import { requireLearner } from "@/lib/session";
import { AiToolsView } from "@/components/cockpit/AiToolsView";

export default async function AiToolsPage() {
  const { userId } = await requireLearner();
  const [tools, missionSubs] = await Promise.all([
    db.tool.findMany({ orderBy: { id: "asc" } }),
    db.submission.findMany({ where: { userId, activity: { in: ["toolmissions", "toolarena"] } } }),
  ]);

  // Mastery grows each time a tool shows up in a completed mission/arena run.
  const uses: Record<string, number> = {};
  for (const s of missionSubs) {
    try {
      const a = JSON.parse(s.answers);
      const names: string[] = a?.tools ?? (a?.tool ? [a.tool] : []);
      for (const n of names) uses[n] = (uses[n] ?? 0) + 1;
    } catch {
      // legacy rows without tool metadata
    }
  }

  return (
    <AiToolsView
      tools={tools.map((t) => ({
        name: t.name,
        category: t.category,
        weeks: t.weeks,
        description: t.description,
        url: t.url,
        mastery: Math.min(100, (uses[t.name] ?? 0) * 25),
      }))}
    />
  );
}
