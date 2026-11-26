# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Skilleareum.AI** — a bilingual (EN/ES) gamified AI-learning platform: a 37-day journey of 13 daily activities, one daily validation assessment, an AI mentor named **Aria**, seven specialist AI agents coordinated by a **SuperMind** orchestrator, and a shareable Career Passport. Stack: Next.js 15 (App Router) + Prisma 6 / SQLite + NextAuth v5 + a single shared Anthropic client.

The whole app is this directory (the project root is `website/`).

## Commands

| Command | What it does |
|---|---|
| `npm run setup` | **Run first.** Writes `.env`/`.env.local`, generates `NEXTAUTH_SECRET`, pushes schema, seeds the DB. |
| `npm run dev` | Start at http://localhost:3000. Visit **`/demo`** for instant login — no account or API key needed. |
| `npm run lint` | ESLint (`eslint-config-next`). |
| `npm run build` / `npm start` | Production build / serve. |
| `npm run db:seed` | Wipe & reseed all content + demo learner (`prisma/seed.ts` then `scripts/import-assessments.mjs`). |
| `npm run check:api-key` | Fails if `ANTHROPIC_API_KEY` is read anywhere except `src/lib/anthropic.ts`. |
| `npm run check:budget` | Prints today's estimated API spend from the `CostLog` table. |
| `npm run preflight` | `check:api-key` + full production build. **This is the gate to run before pushing.** |

- Hard DB reset: `npx prisma db push --force-reset && npm run db:seed`.
- After editing `prisma/schema.prisma`: `npx prisma generate` (also runs on `postinstall`).
- **There is no automated test suite.** Verify changes with `npm run preflight`, the `check:*` scripts, and the `/demo` walkthrough.

## Environment & mock mode

Two env files, both created by `npm run setup`, both required:
- `.env` — read by the **Prisma CLI** (`DATABASE_URL`).
- `.env.local` — read by **Next at runtime** (`ANTHROPIC_API_KEY`, `AI_MOCK_MODE`, model overrides, `NEXTAUTH_*`).

`AI_MOCK_MODE=true` is the **default**: the entire platform runs with zero API calls, every agent returning canned responses from `src/lib/mock-responses.ts`. Set it to `false` with a real key to go live. `DAILY_COST_CAP_USD` (default 5) flips agents back to mock for the rest of the day once exceeded.

## The single-Anthropic-client rule (important)

`src/lib/anthropic.ts` is the **only** file allowed to read `ANTHROPIC_API_KEY` or instantiate the SDK. All 7 agents and the orchestrator call its `callClaude({ agent, mockKey, tier, system, user, json?, userId? })` helper. **Never `new Anthropic(...)` anywhere else** — `npm run check:api-key` enforces this and `preflight` fails otherwise.

`callClaude` resolves a `source` in order: `AI_MOCK_MODE` → `mock`; over budget cap → `mock-budget-cap`; live call → `claude`; live call threw → `mock-fallback` (so one failing slice can't break a whole SuperMind tick). Every live call writes a `CostLog` row; every call with a `userId` writes an `AgentRun` row that surfaces in the `/ai-agents` panel.

Model tier comes from `src/lib/models.ts` `pickModel("fast"|"smart")`: `fast` = `claude-haiku-4-5` (routing/badge/news/analytics), `smart` = `claude-sonnet-4-6` in prod / Haiku in dev (Aria's voice, assessment generation). Override with `ANTHROPIC_MODEL_FAST` / `ANTHROPIC_MODEL_SMART`.

## The SuperMind architecture (the core pattern)

**Agents never call each other directly.** They communicate through a persistent bridge:

- **The bridge** is the `SuperMindState` table — one row per user per section (`assessment` / `roadmap` / `mentor` / `badge` / `analytics` / `news` / `passport`). Helpers in `src/lib/supermind.ts`: `smPublish` (write your own section), `smRead` (read another's), `smSnapshot` (all sections). Bridge writes are intentionally non-fatal (errors swallowed).
- **Each agent** lives in `src/lib/agents/<name>.ts`, publishes its output to its own section, and reads its inputs from other sections. Example: the Assessment Agent publishes a score; the Roadmap Agent reads that score *from the bridge* (no argument is passed) and publishes the new route.
- **The orchestrator** is the POST route `src/app/api/supermind/route.ts` — a single event switch (`heartbeat`, `day_launched`, `assessment_submitted`, `activity_completed`, `hint_requested`, `week_closed`, `programme_completed`). It decides which agents run in what order, then returns a fresh `LearnerState`. It imports agents directly, not via internal fetch.
- **The heartbeat** is the background engine: `src/components/cockpit/CockpitShell.tsx` POSTs `{event:"heartbeat"}` on mount and every 5 min (throttled across tabs via `localStorage`). The server beat is deliberately cheap (two indexed reads) and only does real work — regenerate news + mentor briefing, sweep badge/analytics/passport — on the once-a-day "stale" path.

`src/lib/learnerState.ts` `loadLearnerState(userId)` builds the shared `LearnerState` shape every agent and screen consumes; its `news`/`mentor` fields are hydrated from the bridge.

## Locked product decisions (don't change casually)

- **Assessment routing:** `>80%` accelerated · `60–80%` normal · `<60%` remedial. Three consecutive `>80` scores = `skip` (advances 2 days instead of 1).
- **One assessment:** the QuickCheck (`src/components/assessment/QuickCheck.tsx`) drawing 10 questions from the learner's *current week*. The legacy `/ai-assessment` route redirects to the dashboard.
- **News is model-generated only** (no web search), cached globally per date+language in `DailyNews`.

## Content model

Learning content is **authored, not generated**. Source of truth is `prisma/seedData.ts` (bilingual pools); `prisma/seed.ts` expands those pools into per-day rows across many small per-activity tables (`DailyContent`, `Blog`, `Fact`, `MythQuestion`, `ToolMission`, `JumbledWord`, `MemoryCard`, `PerfectMatch`, …). The daily validation MCQs come from `AssessmentBank`, imported verbatim from `data/web_skilleareum_export.xlsx` by `scripts/import-assessments.mjs` (the xlsx "exports" are dummy data — `seedData.ts` is canonical).

The 13 activities are defined once in `src/lib/activities.ts` (key, order, XP, `passPct`). `src/components/activities/ActivityHost.tsx` maps each key to its game component inside the shared `ActivityShell` (timer / scoring / XP). Badge rules live in `src/lib/badges.ts`.

**SQLite quirk:** many columns store JSON as strings (`LearnerProfile.csp/traits/skills/weakAreas`, `Submission.answers`, `SuperMindState.data`) — `JSON.parse` on read, `JSON.stringify` on write.

## App structure

- `src/app/(learner)/` — the authenticated "cockpit": the layout wraps `CockpitShell`; screens are `dashboard`, `learning-path`, `ai-tools`, `ai-mentor`, `ai-news`, `analyses`, `my-journey`, `career-passport`, plus `activity/[key]` gameplay.
- `src/app/onboarding/` — 3-step intake (learning style, thinking style, AI quiz) that fills `LearnerProfile`.
- `src/app/demo/` — resets and auto-signs-in the demo learner (`juan@demo.skilleareum.ai`).
- `src/app/passport/[publicId]/` — public, shareable Career Passport (no auth).
- `src/app/api/agents/*` — thin per-agent endpoints; `src/app/api/supermind` — the orchestrator.

**Auth:** NextAuth v5 credentials (JWT), configured in `src/auth.ts`; the sign-in page is `/signup`. In server code, get the numeric user id with `currentUserId()` from `@/auth`.

**i18n:** every user-visible string lives in `src/lib/i18n.ts` (`en` + `es`), accessed via the `useT()` hook from `src/components/LanguageProvider.tsx`. UI chrome is fully bilingual; seeded content falls back to English when an ES row is missing.

## Extending the platform (full steps in `docs/HANDOVER.md`)

- **New agent:** add `src/lib/agents/<name>.ts` using `callClaude`; add a `mock-responses.ts` entry under the same key; add a thin route in `api/agents/<name>`; wire it into the `api/supermind` event switch.
- **New activity:** add to `activities.ts`; add EN/ES strings to `i18n.ts`; add content in `activityContent.ts` (+ a model/seed if it needs new content); add the game component and register it in `ActivityHost.tsx`.
- **New language:** extend the `Lang` type and every `i18n.ts` entry; add per-language seed fields; add it to `LangToggle` and `langNote()` in `agents/prompts.ts`.

## Deploy notes

`postinstall` runs `prisma generate` automatically. SQLite is dev-only (Vercel's filesystem is ephemeral); for production switch the datasource `provider` to `postgresql`, set `DATABASE_URL`, then run `prisma migrate` + `db:seed`. Prisma is intentionally pinned to v6 (v7 requires driver adapters).
