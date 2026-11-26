"use client";

import { ExternalLink } from "lucide-react";
import { useT } from "@/components/LanguageProvider";

export function AiToolsView({
  tools,
}: {
  tools: { name: string; category: string; weeks: string; description: string; url: string; mastery: number }[];
}) {
  const { t } = useT();
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{t("navAiTools")}</h1>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tools.map((tool) => (
          <div key={tool.name} className="panel flex flex-col p-4">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h2 className="font-bold">{tool.name}</h2>
              <a
                href={tool.url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${tool.name} — ${t("openTool")}`}
                className="compact rounded-lg p-1.5 text-slate-400 hover:text-cyan-300"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            <p className="text-xs font-semibold text-cyan-400">{tool.category}</p>
            <p className="mb-3 mt-1 flex-1 text-sm text-slate-300">{tool.description}</p>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] uppercase tracking-wide text-slate-500">
                {t("week")} {tool.weeks.replaceAll(",", " · ")}
              </span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 rounded-full bg-slate-800" role="progressbar" aria-valuenow={tool.mastery} aria-valuemin={0} aria-valuemax={100} aria-label={`${tool.name} ${t("mastery")}`}>
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${tool.mastery}%` }} />
                </div>
                <span className="text-xs text-slate-400">{tool.mastery}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
