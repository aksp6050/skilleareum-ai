# Skilleareum.AI — Handover

One page for whoever runs this project.

## Where the single API key lives
`.env.local` → `ANTHROPIC_API_KEY`. It is read in exactly one file: `src/lib/anthropic.ts`. Every agent imports `callClaude()` from there. `npm run check:api-key` enforces this.

## How to switch models
`.env.local`:
- `ANTHROPIC_MODEL_FAST` — routing/badge/news/analytics work (default `claude-haiku-4-5`)
- `ANTHROPIC_MODEL_SMART` — Aria's voice + assessment generation (default `claude-sonnet-4-6` in prod, Haiku in dev)

`AI_MOCK_MODE=true` runs the whole platform with zero API calls.

## How to add a new agent
1. Create `src/lib/agents/<name>.ts` exporting a `run<Name>Agent(userId, ...)` function. Use `callClaude({ agent: "<name>", mockKey: "<name>", tier, system, user })` — never instantiate your own Anthropic client.
2. Add a mock entry in `src/lib/mock-responses.ts` under the same key.
3. Add a thin route at `src/app/api/agents/<name>/route.ts` (copy any existing one).
4. Wire it into the right event handler in `src/app/api/supermind/route.ts`.

## How to add a new daily activity
1. Add its definition to `src/lib/activities.ts` (key, order, XP, pass rule, i18n keys).
2. Add name / why / how-to strings to `src/lib/i18n.ts` (EN + ES).
3. Add a content case to `src/lib/activityContent.ts` (and a model + seed data in `prisma/` if it needs new content).
4. Add the game component and register it in `src/components/activities/ActivityHost.tsx`. The shell (timer, scoring, XP, unlock queue) is inherited automatically.

## How to add a language beyond EN/ES
1. Extend the `Lang` type and every entry in `src/lib/i18n.ts`.
2. Add the language to the seed (`prisma/seedData.ts` pools have per-language fields; `seed.ts` loops `LANGS`).
3. Add the option to `LangToggle` in `src/components/LanguageProvider.tsx` and the signup form.
4. The agents already obey `learner.lang` — update `langNote()` in `src/lib/agents/prompts.ts`.

## Where the cost log lives
`CostLog` table (SQLite: `prisma/dev.db`). Every real API call writes agent, model, tokens, and estimated USD. `npm run check:budget` prints today's totals. `DAILY_COST_CAP_USD` switches agents to mock mode for the rest of the day when exceeded.

## How to wipe and reseed the DB
```bash
npx prisma db push --force-reset
npm run db:seed
```
(Re-creates all content and the demo learner; user accounts are wiped.)

## The demo learner
`/demo` auto-resets and signs in Juan Ramirez (juan@demo.skilleareum.ai / demo-learner), Day 22, accelerated route, 4 badges. Reset logic: `src/app/api/demo/reset/route.ts`.
