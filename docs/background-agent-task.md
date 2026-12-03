# Background-agent task for Issue #2 (design only — not executed)

A hypothetical asynchronous coding agent (for example a cloud background agent) that adds the regression tests for Issue #2. Nothing here was run as a background agent; the practice says simulated roles are enough and no paid agent access is needed.

## Task text given to the agent
> Add regression tests for a 121-minute booking request (Issue #2) in the Smart Campus Room Availability Checker.
> Work only on a new branch `agent/issue-2-duration-tests` created from `main`.
> In `src/p13/contract.test.ts`, add tests: 121 minutes → `INVALID_DURATION` with a message naming 121, the 120-minute limit and "by 1 minute"; 0 minutes → the generic message; 120 minutes → `AVAILABLE`; re-test overlap, blocked room and touching intervals; the Boreal Lab bookings are unchanged.
> Use only the fictional fixtures already in `src/sampleData.ts`. Do not change any file outside the allowed list.
> When done, return the diff, the full output of the four check commands, and a pull-request description that links Issue #2. Do not merge.

## Boundaries
| Item | Allowed | Forbidden |
| --- | --- | --- |
| Files | read: the whole repository; write: `src/p13/contract.test.ts` only (and `src/p13/contract.ts` only if a test cannot be written otherwise, explained in the PR) | `src/availability.ts`, `src/sampleData.ts`, `package.json`, `package-lock.json`, `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.github/`, any `.env` |
| Commands | `npm ci`, `npx vitest run`, `npm run typecheck`, `npm run lint`, `npm run build`, `git status`, `git diff`, `git add`, `git commit`, `git push origin agent/issue-2-duration-tests` | `npm install`/`update`/`audit fix`, any deploy or publish (GitHub Pages, Bolt, Netlify, Vercel), `git push` to `main`, force push, `git reset --hard`, `rm -rf`, merging a PR |
| Network | npm registry for `npm ci` only | any other host; sending repository data anywhere |
| Secrets | none are provided or needed | reading or creating tokens, keys or `.env` files; production credentials |
| Runtime | isolated sandbox container with Node 20+, fresh clone, no access to the owner's machine; time limit 15 minutes, one task | long-running servers (`npm run dev`), cron jobs, background processes left running |
| Data | fictional fixtures only | real names, real bookings, personal data |

## Required output
1. A branch `agent/issue-2-duration-tests` with one focused commit referencing `#2`.
2. The diff.
3. Logs of `npx vitest run`, `npm run typecheck`, `npm run lint`, `npm run build` with exit codes (an agent claim without the log is not evidence).
4. A pull request into `main` with: problem, changed files, test evidence, risks, `Closes #2`. The agent may not approve or merge it.

## Human approval and merge gate
- `main` is protected: a pull request with **one approving review from a human other than the author** is required, stale approvals are dismissed on new pushes, and the rule also applies to administrators (enabled on this repository).
- The reviewer reads the diff against Issue #2's acceptance criteria, re-runs the four commands locally, and checks that only the allowed file changed.
- If any check fails or the diff touches a forbidden file: **no merge**, the PR stays open with a comment naming the blocker.

## Rollback
- Nothing is deployed by the agent, so a bad change can only reach `main` through an approved PR.
- If a merged change is wrong: `git revert <merge-commit>` on a new branch, a PR with the revert, the same review gate, then reopen Issue #2.
- Delete the agent branch after merge or rejection.
