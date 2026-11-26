// Central model picker. "fast" = cheap routing/eval work, "smart" = learner-facing voice.
export function pickModel(tier: "fast" | "smart" = "fast"): string {
  if (tier === "fast") {
    return process.env.ANTHROPIC_MODEL_FAST || "claude-haiku-4-5";
  }
  return (
    process.env.ANTHROPIC_MODEL_SMART ||
    (process.env.NODE_ENV === "production" ? "claude-sonnet-4-6" : "claude-haiku-4-5")
  );
}

export function defaultMaxTokens(): number {
  return process.env.NODE_ENV === "production" ? 1024 : 300;
}
