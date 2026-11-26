// Imports the real MCQ bank from web_skilleareum_export.xlsx (sheet
// "ai_learning_assessments") into the AssessmentBank table. This is the
// curated question source the Assessment Agent serves the daily validation from.
//
// Usage:  node scripts/import-assessments.mjs [path-to-xlsx]
// Default xlsx path: ../web_skilleareum_export.xlsx  (the file the user uploaded)
import { PrismaClient } from "@prisma/client";
import XLSX from "xlsx";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const db = new PrismaClient();
const ROOT = fileURLToPath(new URL("..", import.meta.url));

// Look for the export in a few likely spots; the in-project data/ copy first
// (self-contained, survives a fresh clone), then the parent "Online intern" folder.
const CANDIDATES = [
  process.argv[2],
  path.join(ROOT, "data", "web_skilleareum_export.xlsx"),
  path.join(ROOT, "..", "web_skilleareum_export.xlsx"),
].filter(Boolean);

function findFile() {
  for (const c of CANDIDATES) if (existsSync(c)) return c;
  throw new Error(
    `Could not find web_skilleareum_export.xlsx. Looked in:\n  ${CANDIDATES.join("\n  ")}\n` +
      `Pass the path explicitly: node scripts/import-assessments.mjs "C:/path/to/web_skilleareum_export.xlsx"`
  );
}

function normLang(v) {
  const s = String(v ?? "en").trim().toLowerCase();
  return s.startsWith("es") ? "es" : "en";
}
function normProgram(v) {
  const s = String(v ?? "apprentice").trim().toLowerCase();
  return s.startsWith("gen") ? "genesis" : "apprentice";
}
function normOption(v) {
  const s = String(v ?? "").trim().toUpperCase();
  return ["A", "B", "C", "D"].includes(s) ? s : "A";
}

async function main() {
  const file = findFile();
  console.log(`Reading ${file}`);
  const wb = XLSX.readFile(file);

  // The sheet name is case/space sensitive in the export; match leniently.
  const sheetName = wb.SheetNames.find((n) => n.trim().toLowerCase() === "ai_learning_assessments");
  if (!sheetName) {
    throw new Error(`Sheet "ai_learning_assessments" not found. Available: ${wb.SheetNames.join(", ")}`);
  }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: null });
  console.log(`  ${rows.length} rows in "${sheetName}"`);

  await db.assessmentBank.deleteMany();

  let inserted = 0;
  for (const r of rows) {
    const question = String(r.question ?? "").trim();
    if (!question) continue; // skip blank rows
    await db.assessmentBank.create({
      data: {
        sourceId: r.id != null ? Number(r.id) : null,
        day: Number(r.day) || 1,
        question,
        optionA: String(r.option_a ?? "").trim(),
        optionB: String(r.option_b ?? "").trim(),
        optionC: String(r.option_c ?? "").trim(),
        optionD: String(r.option_d ?? "").trim(),
        correctOption: normOption(r.correct_option),
        programType: normProgram(r.program_type),
        language: normLang(r.language),
      },
    });
    inserted++;
  }

  // Per-bucket summary so we can confirm coverage before the agent relies on it.
  const buckets = await db.assessmentBank.groupBy({
    by: ["language", "programType"],
    _count: true,
  });
  const days = await db.assessmentBank.findMany({ select: { day: true }, distinct: ["day"], orderBy: { day: "asc" } });

  console.log(`Done. Inserted ${inserted} questions.`);
  console.log("  buckets:", buckets.map((b) => `${b.language}/${b.programType}=${b._count}`).join("  "));
  console.log("  days covered:", days.map((d) => d.day).join(","));
}

main()
  .catch((e) => {
    console.error("Import failed:", e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
