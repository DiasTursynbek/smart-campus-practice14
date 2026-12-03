# Review of PR #3 (`fix/duration-feedback` → `main`)

I read AGENTS.md, `src/p13/contract.ts`, `src/p13/contract.test.ts` and the usage in `src/p13/P13App.tsx`. I did not run the tests or edit anything. The one rule I checked against the diff is that `src/availability.ts` and `src/sampleData.ts` must stay unchanged. The diff touches only the two `p13` files, so that holds.

## 1. Security reviewer

**S1. No injection path (info).** `src/p13/contract.ts:54-66`, rendered at `src/p13/P13App.tsx:94`.
- The only caller-controlled value in the message is `duration`. It reaches the message only after `parseDuration` returns a number: `Number.isInteger` for numbers, or `/^-?\d+$/` plus `Number()` for strings.
- The message is built from a number and fixed text, so no markup or free text can get in.
- The UI renders it as a React text node (`{result.message}`). There is no `dangerouslySetInnerHTML` or `innerHTML` anywhere in `src/`.
- No change needed.

**S2. A very long digit string produces `Infinity` or exponent notation in the message (low).** `src/p13/contract.ts:70` feeding `:93` and `:61-62`.
- The earlier code only rejected these inputs. Now they are echoed back.
- A string of about 310 or more digits makes `Number()` return `Infinity`. Because `parseDuration` returns that value as a number, it goes into `tooLongResult`. The message then reads "Infinity minutes is longer than…" and "Shorten the booking by Infinity minutes".
- Values from 1e21 up print as `1e+21`.
- Values above `Number.MAX_SAFE_INTEGER` lose precision, so the echoed figure may differ from what the user typed.
- This isn't exploitable, but it is untrusted input shown to the user.
- Suggestion: in `tooLongResult`, or before the branch at line 93, check `Number.isSafeInteger(duration)`. If it fails, return the generic `validationResult("INVALID_DURATION")`, or use a message that doesn't echo the number, such as "Duration is far above the 120-minute limit."
- AGENTS.md LLM-3 asks to "keep input limits" for untrusted text. A cap on the digit count in the regex would also work.

**S3. Permissions, secrets and dependencies (no finding).** The diff adds no dependencies, network calls, environment variables or file access.

## 2. Performance reviewer

**P1. No real finding.**
- The change adds one constant-time comparison and one template string. It is O(1) per validation.
- The regex is anchored and has no nested quantifiers, so there is no backtracking risk.
- The message length is bounded, at roughly 120 characters, or about 300 in the `Infinity` and exponent case. It is not bounded in a harmful way.
- Validation order is unchanged. Duration is still checked before the range and past-start checks, so no work moved earlier or later in a way that matters.

## 3. Test reviewer

**T1. The generic message for the other invalid inputs is never asserted (medium).** `src/p13/contract.test.ts:152-157`, plus the existing test at line 80.
- Issue #1 requires the generic message to stay unchanged for 0, negative, empty and non-integer input.
- The new test checks `MESSAGES.INVALID_DURATION` only for `0`.
- The existing loop at line 80 checks only `reasonCode`. The loop would still pass if `-10`, `""` or `30.5` accidentally got the new "too long" text.
- Suggestion: in the new `describe`, loop over `["", "   ", "abc", "30.5", 30.5, -10, null, undefined, NaN]` and assert `r.message` is `MESSAGES.INVALID_DURATION` and `r.kind` is `"validation"`.

**T2. 121 with a numeric-string input is untested (low).** `parseDuration` takes strings, which is how the form delivers values. Suggestion: add `"121"` and `" 121 "`, and assert the same message as for the number `121`.

**T3. Precedence with other validation is untested (low).** `src/p13/contract.ts:93-97`.
- The too-long branch now sits ahead of `INVALID_RANGE` and `PAST_START`. The order matches the old behaviour, but nothing pins it.
- Suggestion: add `23:00` with 121 minutes (expect `INVALID_DURATION`, not `INVALID_RANGE`) and `08:00` with 121 minutes (expect `INVALID_DURATION`, not `PAST_START`).

**T4. The edge of the new message is untested (low).**
- The tests cover 121 (singular) and 150 (plural), but not a very large value. See S2.
- A test for a huge digit string would fail today, which would expose the S2 gap.

**T5. The "split it into two bookings" advice is wrong for long durations (low).** `src/p13/contract.ts:63`.
- The advice is correct up to 240 minutes. A 300-minute request needs three bookings.
- No test examines it.
- Suggestion: either word it generically ("or split it into shorter bookings") or compute the count. If you change it, add a test.

**T6. "Other decisions are unchanged" repeats existing tests (info).** `src/p13/contract.test.ts:159-165`.
- It duplicates the T2, T3 and "touching" tests already in the file.
- It adds no new coverage.
- It does no harm, but it can't catch anything the earlier tests would miss.

**T7. The AC5 mutation test is weak against some mutations (low).** `src/p13/contract.test.ts:167-177`.
- The snapshot is taken at collection time with `structuredClone`, and `toEqual` is a deep comparison. That is fine.
- It would not catch a mutation of `SAMPLE_BOOKINGS` itself. It would also not catch a mutation made through a copied array.
- Suggestion: deep-freeze `BOREAL_BOOKINGS` in the test. A mutation then throws in strict mode, which is a stronger check than comparing snapshots.

**T8. Revert check (info).**
- The 121 and 150 tests would fail if the fix were reverted. They assert `121`, `120-minute`, `Shorten the booking by 1 minute or` and `30 minutes`. None of these appear in the generic message. Those two tests are not vacuous.
- The `0`, `120`, "other decisions" and AC5 tests would still pass after a revert. That is expected, because they are guards against regressions, not tests of the fix itself.

**T9. Placement (info).** AGENTS.md section 6 names `src/availability.test.ts` and `src/explain/explain.test.ts` as the test files, and says there were 53 tests at the baseline. The new tests sit in `src/p13/contract.test.ts`, next to the code they test. That is consistent with the existing P13 tests, so I don't count it as a defect. The README or AGENTS.md may still need the new test count.

## Summary

| ID | Perspective | Location | Severity |
|---|---|---|---|
| S2 | Security | `contract.ts:70, 93, 61-62` | low |
| T1 | Test | `contract.test.ts:152-157` | medium |
| T2 | Test | `contract.test.ts` | low |
| T3 | Test | `contract.ts:93-97` | low |
| T4 | Test | `contract.test.ts` | low |
| T5 | Test | `contract.ts:63` | low |
| T7 | Test | `contract.test.ts:167-177` | low |
| S1, T6, T8, T9 | Security / Test | — | info |
| P1 | Performance | — | no finding |
| S3 | Security | — | no finding |

Nothing here is high severity. The fix itself is correct for ordinary inputs, and the reason code and the rules in `src/availability.ts` are untouched. Before merging, I would address T1 and S2 and consider T5.