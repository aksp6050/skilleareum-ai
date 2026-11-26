# Skilleareum.AI

**Play. Learn. Earn. Grow. Repeat.**

A personalized AI learning platform: a 37-day journey of 13 gamified daily activities, 20 real AI tools, a bilingual (EN/ES) "flying cockpit" dashboard, an AI mentor named **Aria**, seven specialist AI agents coordinated by a **SuperMind** orchestrator, and a blockchain-style Career Passport. Built with Next.js 15, Prisma + SQLite, NextAuth, and the Anthropic API.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

## About this project

I built Skilleareum.AI during my internship as an **Agentic AI Developer-Trainee** with **FABc Computer Systems LLC** (FABc Global Companies). It was a remote internship on a US-based project, running from 15 May to 15 June 2026. The brief was a bilingual, gamified learning platform with verifiable credentials, built on an agentic AI architecture.

My thanks to the FABc team for the opportunity and their mentorship.

> The learning content, assessment data and demo learner in this repository are sample data for demonstration only.

---

## Try the demo in 90 seconds

```bash
npm install
npm run setup
npm run dev
```

Then open **http://localhost:3000/demo** — you'll land in the dashboard as *Juan Ramirez* (Day 22, fast-lane route, 4 badges, 1,840 XP). No account or API key needed: the app ships with `AI_MOCK_MODE=true`, so every agent answers with realistic canned responses at zero cost.

## Run with your own API key

1. Open `.env.local` (created by `npm run setup`).
2. Paste your key: `ANTHROPIC_API_KEY=sk-ant-...`
3. Set `AI_MOCK_MODE=false`.
4. Restart `npm run dev`.
5. Sign up at http://localhost:3000 and complete the 3-step onboarding.

> **Set a spend cap first.** Go to console.anthropic.com → Settings → Limits. The app also has its own daily cutoff (`DAILY_COST_CAP_USD=5` in `.env.local`) — when reached, agents fall back to mock mode for the rest of the day.

## How the 7 agents share one key

All seven agents (Roadmap, Assessment, Badge, Mentor, News, Analytics, Passport) and the SuperMind import a single `callClaude()` helper from [`src/lib/anthropic.ts`](src/lib/anthropic.ts) — the **only** file in the project that reads `ANTHROPIC_API_KEY`. Run `npm run check:api-key` to verify the rule holds; every call is also logged to the `CostLog` table (`npm run check:budget` prints today's spend).

## How to switch models

Models are picked in [`src/lib/models.ts`](src/lib/models.ts): the cheap tier defaults to `claude-haiku-4-5` and the smart tier (Aria's voice, assessment generation) to `claude-sonnet-4-6` in production / Haiku in dev. Override either with `ANTHROPIC_MODEL_FAST` / `ANTHROPIC_MODEL_SMART` in `.env.local` — no code changes needed.

## Folder map

```
prisma/
  schema.prisma        Database models (users, content, submissions, badges…)
  seedData.ts          Authored 37-day curriculum + activity content (EN/ES)
  seed.ts              Expands content pools into per-day rows + demo learner
scripts/
  setup.mjs            One-command setup (env, secret, db, seed)
  check-api-key.mjs    Fails if the API key is read outside lib/anthropic.ts
  check-budget.ts      Prints today's API cost from CostLog
src/
  auth.ts              NextAuth (credentials) config
  lib/
    anthropic.ts       THE single Anthropic client + cost log + budget cap
    models.ts          pickModel("fast" | "smart")
    i18n.ts            Every user-visible string, EN + ES
    learnerState.ts    Shared learnerState contract for all agents
    activities.ts      The 13 daily activities: keys, XP, pass rules
    badges.ts          Rule evaluation for the 9 badges
    agents/            The 7 agents' core logic + prompts
  app/
    page.tsx           Landing page
    signup|login/      Auth screens
    onboarding/        3-step assessment (learning style, thinking style, AI quiz)
    (learner)/         The 8 cockpit screens + /activity/[key] gameplay
    demo/              One-click demo login
    passport/[id]/     Public shareable Career Passport
    api/agents/*       7 agent endpoints   api/supermind  The orchestrator
docs/HANDOVER.md       One-page guide for whoever runs the project
```

## Deploy to Vercel

1. Push this repo to GitHub and import it at vercel.com/new.
2. Add the env vars from `.env.example` in the Vercel project settings (at minimum `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `DATABASE_URL`, and `AI_MOCK_MODE=true` or a real key).
3. Deploy — `prisma generate` runs automatically via the `postinstall` hook.

> **SQLite note:** SQLite is perfect for the local demo, but Vercel's filesystem is ephemeral — use Postgres (Vercel Postgres, Neon, or Supabase) for real users. Migration is 3 steps: (1) set `DATABASE_URL` to your Postgres URL, (2) change `provider = "sqlite"` to `"postgresql"` in `prisma/schema.prisma`, (3) run `npx prisma migrate dev && npm run db:seed`.

## Useful commands

| Command | What it does |
|---|---|
| `npm run setup` | Create env files, generate secret, build + seed the DB |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm run db:seed` | Wipe and reseed all learning content (and the demo learner) |
| `npm run check:api-key` | Verify the single-API-key rule |
| `npm run check:budget` | Print today's estimated API spend |
| `npm run preflight` | Key check + full production build |

## Estimated cost

With mock mode: **$0**. With a real key, one learner-day (mentor briefing, hints, validation generation and scoring) ≈ 10–15 calls. On Haiku that's roughly **$0.05–$0.15 per learner for the full 37 days**; on Sonnet for the smart tier only, **$0.50–$1.50 per learner** — comfortably inside the $50/learner pilot package.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `npm run dev` errors about Prisma client | `npx prisma generate` |
| Errors about missing env vars | `npm run setup` (creates `.env.local` and `.env`) |
| Agents give generic responses | `AI_MOCK_MODE` is `true` — set it to `false` with a real key |
| Spanish shows English content | UI chrome is fully bilingual; seeded learning content falls back to English where an ES row is missing |
| Costs spiking | `npm run check:budget`; set `ANTHROPIC_MODEL_SMART=claude-haiku-4-5` |
| Demo learner broken | Visit `/demo` again — it resets Juan automatically |
| Vercel build fails on Prisma | The `postinstall: prisma generate` hook must be present in package.json |
