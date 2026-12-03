# AGENTS.md

Single source of rules for coding agents in this repository. Follow it exactly.

## 1. Purpose
- Smart Campus room availability checker. A student checks ONE selected room at a time (five fictional rooms and bookings in `src/sampleData.ts`).
- User story: as a student, I want to check a room's availability so I can choose a valid booking time.
- It is a read-only checker: it answers Available / Unavailable with a reason. It never creates, saves or edits a booking.
- Optional "Explain availability": a mock LLM adapter writes a short explanation of a decision that is already made.
- It does not have a backend, login, database, persistence (localStorage, files), real model calls or new screens.

## 2. Architecture (current)
- `src/availability.ts` — pure rules: `checkAvailability(room, start, end, currentMinutes, bookings)`, `getInputHints`, `intervalsOverlap`.
- `src/timeUtils.ts` — HH:MM <-> minutes, duration label, constants (120 min, 1440 min).
- `src/types.ts` — `Room`, `Booking`, `Decision`, `ReasonCode`. `src/sampleData.ts` — fictional fixtures.
- `src/App.tsx` — page state, form inputs, inline hints; builds the `ExplainInput` from the decision.
- `src/components/` — `RoomSelector`, `Timeline`, `ResultPanel`, `ExplainPanel.tsx` (UI only).
- `src/explain/` — optional explanation feature:
  - `contract.ts` — `ExplainInput`, input validation, output validation (`validateExplanation`).
  - `prompt.ts` — system instruction and `<data>` prompt (JSON, `<` escaped).
  - `adapters.ts` — `LlmAdapter` and the mock adapter (normal / slow / error / invalid).
  - `explainAvailability.ts` — timeout, validation, labelled deterministic fallback.
  - `explain.test.ts` — Vitest suite for the above.
- `src/availability.test.ts` — Vitest suite for the booking rules (T01 onwards).
- Rule: the deterministic `checkAvailability` is the ONLY source of truth. The LLM explains its result and never decides or changes availability or bookings.

## 3. Setup
- Node.js 20 or newer (tested with Node 25.6.0 / npm 11).
- Install with `npm ci` from the committed `package-lock.json`. Do not use `npm install` (it may rewrite the lockfile).
- No environment variables are needed; there is no `.env`.

## 4. Safe commands (run without asking)
- `npm ci`
- `npx vitest run` (same as `npm test`)
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Read-only file search and reading files.
- Ask first: `npm run dev` (opens a local port), `npm audit --omit=dev` (contacts the npm registry).

## 5. Coding conventions
- TypeScript only; use the `@/` alias for imports from `src/` (e.g. `@/availability`).
- Rules live in pure functions; do not mutate booking fixtures or arguments.
- UI components are presentation-only: no booking rules inside components.
- No new patterns (Singleton, Factory, class hierarchies, new state libraries) without a concrete reason stated in the report.
- Small, focused diffs. Do not add features beyond the approved task. Keep existing UI texts unless the task changes them.

## 6. Test expectations
- Tests live next to the code: `src/availability.test.ts` and `src/explain/explain.test.ts` (53 tests in total at the baseline).
- Add a regression test for every bug fix.
- Never delete, skip or weaken existing assertions or fixtures.
- Run the full suite (`npx vitest run`) before reporting; report the real count and result.

## 7. Acceptance criteria that must remain true
- AC1: reject start >= end and past requests (start must be after the current time; 0 <= start < end <= 1440).
- AC2: reject durations longer than 120 minutes (exactly 120 is allowed).
- AC3: reject a blocked room.
- AC4: reject overlaps; allow bookings touching only at endpoints.
- AC5: return Available / Unavailable without mutating booking data.
- AC6: keep clear validation feedback on desktop and mobile.
- LLM-1: the explanation never changes the status or the booking data.
- LLM-2: invalid input, timeout, error or invalid model output falls back to a standard explanation labelled "not AI-generated".
- LLM-3: only the mock adapter runs in the browser; user text and model output are untrusted (keep input limits, timeout, output validation).

## 8. Forbidden actions
For Claude Code these rules are also enforced by `.claude/settings.json`: its `deny` rules apply immediately; its `allow` rules (the safe commands above) apply only after the human owner opens Claude Code here once and accepts the workspace trust dialog. Other tools do not read this file, so the rules below still apply to them.
- No secrets, API keys, tokens or `.env` files; never read or create them.
- No production deployment or publishing (Bolt, Netlify, Vercel, GitHub Pages); only the human owner publishes.
- No destructive commands: `rm -rf`, `git reset --hard`, `git push --force`, `git clean`, deleting tests or fixtures.
- No adding, upgrading or removing dependencies without explicit human approval.
- No network calls to external services; do not send project data anywhere.
- No work outside this folder.
- No `git commit`, `git push`, new branches or tags unless the human owner asks; the owner commits reviewed changes.
- Do not edit AGENTS.md or CLAUDE.md yourself; propose changes to the owner.

## 9. Review gates (before a change is accepted)
1. Tests, type check, lint and build all pass; paste the real output (an agent claim is not evidence).
2. The human owner reviews the diff; unrelated refactoring is rejected.
3. AC6 is checked manually at desktop width and 375 px width.
4. Report the changed files, the rationale and the remaining risks.
