"use client";

// SuperMind control panel: live status of all 7 agents.
//   • Top strip: mode (mock | live), today's cost & tokens, "Run SuperMind tick" button.
//   • 7 cards, one per agent (DAG order), each showing source pill, latency,
//     last input preview, last output preview, and a per-agent Run button.
//   • Recent activity log at the bottom.
import { useCallback, useEffect, useState } from "react";
import { Play, Zap, AlertCircle, CheckCircle2, Sparkles } from "lucide-react";
import { useT } from "@/components/LanguageProvider";
import { Mascot } from "@/components/mascot/Mascot";
import { AGENTS, type AgentMeta } from "@/lib/agentMeta";

type AgentRun = {
  id: number;
  agent: string;
  source: string;
  model: string;
  tier: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
  inputPreview: string;
  outputPreview: string;
  error: string | null;
  createdAt: string;
};

type RunsResponse = {
  mode: "mock" | "live";
  latestPerAgent: Record<string, AgentRun | null>;
  recent: AgentRun[];
  todayCostUsd: number;
  todayInputTokens: number;
  todayOutputTokens: number;
};

type TickStep = { agent: string; step: number; source: string; latencyMs: number; ok: boolean; preview: string; error?: string };
type TickResponse = { ok: boolean; totalLatencyMs: number; steps: TickStep[]; mode: "mock" | "live"; summary: Record<string, unknown> };

const SOURCE_STYLE: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  claude:           { label: "Claude (live)", color: "text-emerald-300", bg: "bg-emerald-950/60 border-emerald-700", dot: "bg-emerald-400" },
  mock:             { label: "Mock",          color: "text-slate-300",   bg: "bg-slate-800/60 border-slate-700",    dot: "bg-slate-400" },
  "mock-fallback":  { label: "Mock fallback", color: "text-amber-300",   bg: "bg-amber-950/60 border-amber-700",    dot: "bg-amber-400" },
  "mock-budget-cap":{ label: "Budget cap",    color: "text-rose-300",    bg: "bg-rose-950/60 border-rose-700",      dot: "bg-rose-400" },
  deterministic:    { label: "Deterministic", color: "text-cyan-300",    bg: "bg-cyan-950/60 border-cyan-700",      dot: "bg-cyan-400" },
  curated:          { label: "Curated",       color: "text-violet-300",  bg: "bg-violet-950/60 border-violet-700",  dot: "bg-violet-400" },
  "bank-fallback":  { label: "Bank fallback", color: "text-amber-300",   bg: "bg-amber-950/60 border-amber-700",    dot: "bg-amber-400" },
  error:            { label: "Error",         color: "text-rose-300",    bg: "bg-rose-950/60 border-rose-700",      dot: "bg-rose-400" },
};

function SourcePill({ source }: { source: string }) {
  const s = SOURCE_STYLE[source] ?? SOURCE_STYLE.mock;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${s.bg} ${s.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden /> {s.label}
    </span>
  );
}

function AgentCard({
  meta, run, onRun, busy,
}: {
  meta: AgentMeta;
  run: AgentRun | null;
  onRun: (agent: string) => void;
  busy: boolean;
}) {
  const { t } = useT();
  return (
    <div className="panel flex flex-col gap-3 p-4">
      <header className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden>{meta.emoji}</span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-bold leading-tight">{meta.name}</h3>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
              step {meta.step}
            </span>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
              {meta.tier}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-cyan-300">{meta.owns}</p>
        </div>
      </header>

      <p className="text-xs text-slate-400">{meta.description}</p>

      {run ? (
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <SourcePill source={run.source} />
            <span className="text-slate-400">{run.model}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{run.latencyMs} ms</span>
            {run.estCostUsd > 0 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-yellow-300">${run.estCostUsd.toFixed(5)}</span>
              </>
            )}
            <span className="ml-auto text-slate-500">{new Date(run.createdAt).toLocaleTimeString()}</span>
          </div>
          {run.error ? (
            <p className="flex items-start gap-1.5 text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {run.error}
            </p>
          ) : (
            <>
              <div>
                <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">input</p>
                <p className="line-clamp-2 text-slate-300">{run.inputPreview || "—"}</p>
              </div>
              <div>
                <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">output</p>
                <p className="line-clamp-3 text-slate-200">{run.outputPreview || "—"}</p>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-800 p-3 text-center text-xs text-slate-500">
          {t("noDataYet")}
        </div>
      )}

      <button
        onClick={() => onRun(meta.key)}
        disabled={busy}
        className="btn flex items-center justify-center gap-2 rounded-full border border-cyan-700 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-950 disabled:opacity-50"
        aria-label={`Run ${meta.name}`}
      >
        <Play className="h-3.5 w-3.5" aria-hidden /> Run
      </button>
    </div>
  );
}

export function AgentsView() {
  const [data, setData] = useState<RunsResponse | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tick, setTick] = useState<TickResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/agents/runs");
      if (res.ok) setData(await res.json());
    } catch {
      // dashboard tolerates transient failures
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function runAgent(agent: string) {
    setBusy(agent);
    try {
      const url = agent === "mentor" ? "/api/agents/mentor?action=daily-briefing" : `/api/agents/${agent}`;
      await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    } catch {
      // any error is already persisted to AgentRun via the call site
    } finally {
      setBusy(null);
      refresh();
    }
  }

  async function runTick() {
    setBusy("tick");
    setTick(null);
    try {
      const res = await fetch("/api/agents/tick", { method: "POST" });
      const json = await res.json();
      setTick(json);
    } finally {
      setBusy(null);
      refresh();
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Sparkles className="h-6 w-6 text-cyan-400" aria-hidden /> SuperMind
          </h1>
          <p className="text-sm text-slate-400">
            Seven specialist agents coordinated by one orchestrator. Each owns a disjoint slice of <code>learnerState</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${data?.mode === "live" ? "border-emerald-700 bg-emerald-950/60 text-emerald-300" : "border-slate-700 bg-slate-800/60 text-slate-300"}`}>
            mode: {data?.mode ?? "…"}
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800/60 px-3 py-1 text-xs font-semibold text-slate-300">
            today: ${data?.todayCostUsd.toFixed(4) ?? "0.0000"} · in {data?.todayInputTokens ?? 0} / out {data?.todayOutputTokens ?? 0}
          </span>
          <button
            onClick={runTick}
            disabled={busy !== null}
            className="btn flex items-center gap-2 rounded-full bg-cyan-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" aria-hidden /> Run SuperMind tick
          </button>
        </div>
      </header>

      {tick && (
        <section className="panel space-y-3 p-4" aria-label="Tick result">
          <header className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden /> Last tick — {tick.totalLatencyMs} ms
            </h2>
            <span className="text-xs uppercase tracking-wide text-slate-500">{tick.mode}</span>
          </header>
          <ol className="space-y-1.5 text-sm">
            {tick.steps.map((s, i) => (
              <li key={i} className="flex flex-wrap items-start gap-2">
                <span className="min-w-[1.5rem] font-mono text-slate-500">{s.step}.</span>
                <span className="min-w-[6.5rem] font-semibold text-cyan-200">{s.agent}</span>
                <SourcePill source={s.source} />
                <span className="text-slate-500">{s.latencyMs} ms</span>
                <span className="flex-1 text-slate-300">→ {s.error ?? (s.preview || "—")}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* The 7 agent cards, in DAG order */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {AGENTS.map((meta) => (
          <AgentCard
            key={meta.key}
            meta={meta}
            run={(data?.latestPerAgent[meta.key] as AgentRun) ?? null}
            onRun={runAgent}
            busy={busy !== null}
          />
        ))}
      </section>

      {/* Recent activity */}
      {data && data.recent.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <Mascot size={28} /> Recent activity
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-left text-slate-500">
                  <th className="py-2 pr-3">when</th>
                  <th className="pr-3">agent</th>
                  <th className="pr-3">source</th>
                  <th className="pr-3">model</th>
                  <th className="pr-3">latency</th>
                  <th className="pr-3">tokens</th>
                  <th>output</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.id} className="border-b border-slate-900/60">
                    <td className="py-1.5 pr-3 text-slate-500">{new Date(r.createdAt).toLocaleTimeString()}</td>
                    <td className="pr-3 font-semibold text-cyan-200">{r.agent}</td>
                    <td className="pr-3"><SourcePill source={r.source} /></td>
                    <td className="pr-3 text-slate-400">{r.model}</td>
                    <td className="pr-3 text-slate-400">{r.latencyMs} ms</td>
                    <td className="pr-3 text-slate-400">{r.inputTokens}/{r.outputTokens}</td>
                    <td className="line-clamp-1 text-slate-300">{r.error ?? r.outputPreview}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
