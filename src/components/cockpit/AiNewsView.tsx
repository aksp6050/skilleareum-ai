"use client";

import Link from "next/link";
import { Newspaper, Wrench, ExternalLink } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";

type NewsItem = { headline: string; body: string };

type Today = {
  headline: string;
  body: string;
  items: NewsItem[];
  date: string;
  toolName: string;
  toolDescription: string;
  toolWeek: number;
};

export function AiNewsView({
  today,
  tools,
}: {
  today: Today | null;
  tools: { name: string; category: string; description: string; url: string; weeks: string }[];
  lang: "en" | "es";
}) {
  const { t } = useT();
  const todaysTool = tools.find((tool) => tool.name === today?.toolName);
  // Lead story is featured on top; the rest of today's digest fills the grid.
  const moreStories = today?.items?.slice(1) ?? [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Newspaper className="h-6 w-6 text-cyan-400" aria-hidden /> {t("navAiNews")}
        </h1>
        <p className="text-sm text-slate-400">{t("todaysIntel")}</p>
      </header>

      {today ? (
        <section className="panel relative overflow-hidden p-6">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-2xl" aria-hidden />
          <div className="mb-3 flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 font-bold text-rose-300">
              <span className="pulse-glow h-1.5 w-1.5 rounded-full bg-rose-400" aria-hidden /> {t("live")}
            </span>
            <span className="text-slate-500">{new Date(today.date).toLocaleDateString()}</span>
          </div>
          <h2 className="mb-3 text-2xl font-bold leading-tight">{today.headline}</h2>
          <p className="leading-relaxed text-slate-300">{today.body}</p>
        </section>
      ) : (
        <section className="panel flex items-center gap-3 p-4">
          <Mascot size={48} />
          <p className="text-slate-300">{t("ariaHiccup")}</p>
        </section>
      )}

      {todaysTool && (
        <section className="panel p-6">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <Wrench className="h-5 w-5 text-emerald-400" aria-hidden /> {t("toolOfDay")}
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-bold text-cyan-200">{todaysTool.name}</p>
              <p className="text-xs uppercase tracking-wide text-cyan-400">{todaysTool.category}</p>
              <p className="mt-1 text-sm text-slate-300">{todaysTool.description}</p>
            </div>
            <a
              href={todaysTool.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${todaysTool.name} — ${t("openTool")}`}
              className="btn inline-flex items-center justify-center gap-2 self-start rounded-full bg-cyan-500 px-5 py-2 font-bold text-slate-950 hover:bg-cyan-400 sm:self-auto"
            >
              <ExternalLink className="h-4 w-4" aria-hidden /> {t("openTool")}
            </a>
          </div>
          <Link href="/ai-tools" className="mt-3 inline-block text-xs text-cyan-300 hover:text-white">
            → {t("navAiTools")}
          </Link>
        </section>
      )}

      {moreStories.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{t("todaysIntel")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {moreStories.map((s, i) => (
              <article key={i} className="panel p-4">
                <h3 className="mb-1 font-bold leading-tight">{s.headline}</h3>
                <p className="text-sm text-slate-300">{s.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
