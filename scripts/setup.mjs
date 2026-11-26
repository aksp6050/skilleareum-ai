// One-command setup: env files, secret generation, database, seed.
// Run with: npm run setup
import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";

function run(cmd) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

// 1. .env.local from the example
if (!existsSync(".env.local")) {
  copyFileSync(".env.example", ".env.local");
  console.log("✓ Created .env.local from .env.example");
}

// 2. Generate NEXTAUTH_SECRET if it's still the placeholder
let env = readFileSync(".env.local", "utf8");
if (env.includes("run-openssl-rand-base64-32-to-generate")) {
  env = env.replace("run-openssl-rand-base64-32-to-generate", randomBytes(32).toString("base64"));
  writeFileSync(".env.local", env);
  console.log("✓ Generated NEXTAUTH_SECRET");
}

// 3. .env for the Prisma CLI (it doesn't read .env.local)
if (!existsSync(".env")) {
  writeFileSync(".env", "DATABASE_URL=file:./dev.db\n");
  console.log("✓ Created .env for Prisma");
}

// 4. Database
run("npx prisma generate");
run("npx prisma db push");
run("npx tsx prisma/seed.ts");

console.log(`
✓ Setup complete.
  1. (Optional) Add your ANTHROPIC_API_KEY to .env.local and set AI_MOCK_MODE=false
     — the app runs fully in mock mode without a key.
  2. Run: npm run dev
  3. Open http://localhost:3000  (instant demo: http://localhost:3000/demo)
`);
