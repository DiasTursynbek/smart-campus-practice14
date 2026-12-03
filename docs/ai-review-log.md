# AI-agent review of PR #3 (simulated, read-only)

- Tool: Claude Code 2.1.322 in headless mode, model `claude-sonnet-5-5`, tools **Read, Glob, Grep only** (no edits, no shell, no network).
- Input: the PR diff (`git diff main...fix/duration-feedback -- src`) and the repository files; three separate reviewer perspectives: security, performance, tests.
- Raw prompt and complete response: `Practice14/work/ai_raw/s4_ai_review/` (kept with the report).
- Verification: every claim was re-run by me against the branch code (`vite-node` script calling `checkRequest`, output saved as evidence) before classifying it. No AI claim was accepted without that check.

| ID | Perspective | File / line | Severity (AI) | Finding | My verification | Class | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Security | `src/p13/contract.ts` 54–66, `P13App.tsx` 94 | info | Only a parsed number reaches the message; React renders it as text, no `innerHTML` | grep: no `dangerouslySetInnerHTML`/`innerHTML` in `src/` | confirmed (no defect) | none |
| S2 | Security | `contract.ts` 70, 93, 61–62 | low | A 400-digit string or `1e21` is echoed as "Infinity minutes …" / "1e+21 minutes …" | Re-run: `"9"×400` → "Infinity minutes is longer … by Infinity minutes"; `1e21` → "1e+21 minutes …" | **confirmed** | fix: only echo safe integers, otherwise the generic message |
| S3 | Security | — | — | No new dependencies, secrets, network or file access | diff contains only the two files | confirmed (no defect) | none |
| P1 | Performance | — | — | O(1) change, anchored regex, bounded message | reviewed diff | confirmed (no defect) | none |
| T1 | Tests | `contract.test.ts` 80, new block | medium | Generic message is asserted only for 0; the old loop checks only `reasonCode` | Re-run: "", "abc", "30.5", −10, NaN all return the generic text today, but no test would catch a change | **confirmed** (test gap) | add a loop asserting the generic message |
| T2 | Tests | `contract.test.ts` | low | `"121"` as a string (how a form sends it) is untested | Re-run: `"121"` gives the same message as 121 | **confirmed** (test gap) | add test |
| T3 | Tests | `contract.ts` 93–97 | low | Precedence vs `INVALID_RANGE` / `PAST_START` untested | Re-run: 23:00/121 and 08:00/121 → `INVALID_DURATION` | **confirmed** (test gap) | add tests |
| T4 | Tests | `contract.test.ts` | low | No test for a huge value | same as S2 | confirmed | add test with the S2 fix |
| T5 | Tests / UX | `contract.ts` 63 | low | "split it into two bookings" is wrong above 240 minutes | Re-run: 300 → "… by 180 minutes or split it into two bookings" (needs three) | **confirmed** | wording: "split it into shorter bookings" |
| T6 | Tests | `contract.test.ts` 159–165 | info | "Other decisions are unchanged" duplicates older tests | true, but it is the re-test the practice asks for | confirmed (keep) | none |
| T7 | Tests | `contract.test.ts` 167–177 | low | Snapshot test would not catch some mutations; suggests deep-freezing | No code path mutates bookings; the suggestion is hardening, not a defect shown by any failing case | **unverified** | not applied |
| T8 | Tests | — | info | 121/150 tests fail if the fix is reverted; guard tests do not | consistent with the design | confirmed | none |
| T9 | Docs | `AGENTS.md` §6 | info | AGENTS.md still says 53 baseline tests (now 86 → 92) | true; AGENTS.md is protected from agent edits | confirmed | out of scope, noted |

No finding was classed **unsupported**. Severity is the AI's; I agree with it after verification.
