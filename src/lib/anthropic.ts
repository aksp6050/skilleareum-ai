// THE ONLY FILE in the project that reads ANTHROPIC_API_KEY.
// All 7 agents and the SuperMind import callClaude from here.
import Anthropic from "@anthropic-ai/sdk";
import { pickModel, defaultMaxTokens } from "./models";
import { getMock } from "./mock-responses";
import { db } from "./db";
import { todayStr } from "./utils";

export type AgentSource = "mock" | "claude" | "mock-fallback" | "mock-budget-cap";

function mockMode(): boolean {
  return process.env.AI_MOCK_MODE === "true";
}

let client: Anthropic | null = null;
let announced = false;

function getClient(): Anthropic {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "sk-ant-...") {
    throw new Error(
      "No Anthropic API key found. Open .env.local and paste your key as ANTHROPIC_API_KEY=sk-ant-... " +
        "(or set AI_MOCK_MODE=true to run without one)."
    );
  }
  if (!client) {
    client = new Anthropic({ apiKey: key });
    if (!announced) {
      announced = true;
      console.log(
        `✓ Anthropic client initialized (fast: ${pickModel("fast")}, smart: ${pickModel("smart")}). Single shared key in use.`
      );
    }
  }
  return client;
}

// Rough pricing per 1M tokens (USD) for budget estimation only.
const PRICES: Record<string, { in: number; out: number }> = {
  "claude-haiku-4-5": { in: 1, out: 5 },
  "claude-sonnet-4-6": { in: 3, out: 15 },
};

function estimateCost(model: string, inTok: number, outTok: number): number {
  const p = PRICES[model] ?? PRICES["claude-sonnet-4-6"];
  return (inTok * p.in + outTok * p.out) / 1_000_000;
}

export async function dailySpendUsd(): Promise<number> {
  const rows = await db.costLog.aggregate({
    where: { date: todayStr() },
    _sum: { estCostUsd: true },
  });
  return rows._sum.estCostUsd ?? 0;
}

async function overDailyCap(): Promise<boolean> {
  const cap = parseFloat(process.env.DAILY_COST_CAP_USD || "5");
  if (!cap || Number.isNaN(cap)) return false;
  return (await dailySpendUsd()) >= cap;
}

export type CallClaudeOpts = {
  agent: string; // who is calling — used for cost logging and mock lookup
  mockKey?: string; // mock-responses key; defaults to agent name
  system: string;
  user: string | object;
  tier?: "fast" | "smart";
  maxTokens?: number;
  json?: boolean; // parse the response as JSON (strips code fences)
  userId?: number; // for AgentRun logging — surfaces to the /ai-agents UI
};

export type CallClaudeResult = {
  text: string;
  source: AgentSource;
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
};

async function logAgentRun(opts: CallClaudeOpts, res: CallClaudeResult, error?: string) {
  if (!opts.userId) return;
  // Truncated previews so we don't fill the DB
  const inputPreview =
    typeof opts.user === "string" ? opts.user.slice(0, 500) : JSON.stringify(opts.user).slice(0, 500);
  const outputPreview = (res.text || "").slice(0, 500);
  await db.agentRun
    .create({
      data: {
        userId: opts.userId,
        agent: opts.agent,
        mockKey: opts.mockKey ?? opts.agent,
        source: res.source,
        model: res.model,
        tier: opts.tier ?? "fast",
        latencyMs: res.latencyMs,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        inputPreview,
        outputPreview,
        error: error ?? null,
      },
    })
    .catch(() => {});
}

/**
 * The single shared entry point for all 7 agents.
 * Returns text + source so the orchestrator and dashboard know if it was mock, live, or a fallback.
 *
 * Source resolution:
 *   1. AI_MOCK_MODE=true                  → "mock"
 *   2. over DAILY_COST_CAP_USD            → "mock-budget-cap"
 *   3. real Claude call                   → "claude"
 *   4. real call failed                   → "mock-fallback" (so one slice down doesn't fail a tick)
 */
export async function callClaude(opts: CallClaudeOpts): Promise<CallClaudeResult> {
  const mockKey = opts.mockKey ?? opts.agent;
  const model = pickModel(opts.tier ?? "fast");
  const t0 = Date.now();

  if (mockMode()) {
    const text = getMock(mockKey, opts);
    const result: CallClaudeResult = { text, source: "mock", model, latencyMs: Date.now() - t0, inputTokens: 0, outputTokens: 0, estCostUsd: 0 };
    await logAgentRun(opts, result);
    return result;
  }
  if (await overDailyCap()) {
    const text = getMock(mockKey, opts);
    const result: CallClaudeResult = { text, source: "mock-budget-cap", model, latencyMs: Date.now() - t0, inputTokens: 0, outputTokens: 0, estCostUsd: 0 };
    await logAgentRun(opts, result);
    return result;
  }

  const maxTokens = opts.maxTokens ?? defaultMaxTokens();
  const userText =
    typeof opts.user === "string" ? opts.user : JSON.stringify(opts.user);

  try {
    const res = await getClient().messages.create({
      model,
      max_tokens: maxTokens,
      system: opts.system,
      messages: [{ role: "user", content: userText }],
    });

    const inputTokens = res.usage?.input_tokens ?? 0;
    const outputTokens = res.usage?.output_tokens ?? 0;
    const estCostUsd = estimateCost(model, inputTokens, outputTokens);

    await db.costLog
      .create({
        data: { agent: opts.agent, model, inputTokens, outputTokens, estCostUsd, date: todayStr() },
      })
      .catch(() => {});

    const block = res.content.find((b) => b.type === "text");
    const text = block && block.type === "text" ? block.text.trim() : "";
    const result: CallClaudeResult = {
      text, source: "claude", model, latencyMs: Date.now() - t0, inputTokens, outputTokens, estCostUsd,
    };
    await logAgentRun(opts, result);
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Fall back to mock so one slice failure can't take down a SuperMind tick.
    const text = getMock(mockKey, opts);
    const result: CallClaudeResult = {
      text, source: "mock-fallback", model, latencyMs: Date.now() - t0, inputTokens: 0, outputTokens: 0, estCostUsd: 0,
    };
    await logAgentRun(opts, result, msg);
    return result;
  }
}

// Tolerant JSON parser for model output — strips markdown fences if present.
export function parseJsonResponse<T = unknown>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) return JSON.parse(fence[1].trim()) as T;
    const brace = text.match(/[{[][\s\S]*[}\]]/);
    if (brace) return JSON.parse(brace[0]) as T;
    throw new Error(`Could not parse JSON from model response: ${text.slice(0, 200)}`);
  }
}
