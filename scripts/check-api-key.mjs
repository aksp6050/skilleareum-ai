// Fails if ANTHROPIC_API_KEY is referenced anywhere in src/ outside
// src/lib/anthropic.ts — the single-key rule for all 7 agents.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(ROOT, "src");
const ALLOWED = join("src", "lib", "anthropic.ts");

const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx|js|mjs)$/.test(name)) {
      if (readFileSync(full, "utf8").includes("ANTHROPIC_API_KEY")) {
        hits.push(relative(ROOT, full));
      }
    }
  }
}
walk(SRC);

const offenders = hits.filter((h) => h.split(sep).join("/") !== ALLOWED.split(sep).join("/"));
if (offenders.length > 0) {
  console.error("✗ ANTHROPIC_API_KEY referenced outside src/lib/anthropic.ts:");
  for (const o of offenders) console.error("  - " + o);
  process.exit(1);
}
if (hits.length === 0) {
  console.error("✗ ANTHROPIC_API_KEY not found in src/lib/anthropic.ts — did the file move?");
  process.exit(1);
}
console.log("✓ Single API key rule holds: only src/lib/anthropic.ts reads ANTHROPIC_API_KEY.");
