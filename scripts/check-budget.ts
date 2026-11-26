// Prints today's estimated API spend from the CostLog table.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db.costLog.groupBy({
    by: ["agent", "model"],
    where: { date: today },
    _sum: { estCostUsd: true, inputTokens: true, outputTokens: true },
    _count: true,
  });

  if (rows.length === 0) {
    console.log(`No API calls logged today (${today}). Mock mode keeps this at $0.`);
    return;
  }

  let total = 0;
  console.log(`API cost log for ${today}:`);
  for (const r of rows) {
    const cost = r._sum.estCostUsd ?? 0;
    total += cost;
    console.log(
      `  ${r.agent.padEnd(12)} ${r.model.padEnd(22)} calls=${r._count} in=${r._sum.inputTokens} out=${r._sum.outputTokens} ≈ $${cost.toFixed(4)}`
    );
  }
  console.log(`  TOTAL ≈ $${total.toFixed(4)} (cap: $${process.env.DAILY_COST_CAP_USD ?? "5"})`);
}

main().finally(() => db.$disconnect());
