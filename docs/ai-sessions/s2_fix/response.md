**Files changed**
- `src/p13/contract.ts`
- `src/p13/contract.test.ts`

I haven't run anything, so none of this is verified yet.

**Change**
- **`contract.ts`:** I added a small `plural` helper and a `tooLongResult(duration)` function. In `validateAndParse`, a whole-number duration above `MAX_BOOKING_MINUTES` now returns that result before the existing check.
  - The result keeps `available: false`, `reasonCode: "INVALID_DURATION"` and `kind: "validation"`.
  - For 121 minutes the message is "121 minutes is longer than the 120-minute (2-hour) limit. Shorten the booking by 1 minute or split it into two bookings."
  - The limit and the hours figure (`MAX_BOOKING_MINUTES / 60`) come from the constant, and "minute"/"minutes" is chosen from the count.
  - Zero, negative, empty and non-integer durations still return the generic `MESSAGES.INVALID_DURATION`.
  - The order of the other checks is unchanged, and the `MESSAGES` keys are untouched.
- **`contract.test.ts`:** I appended a `describe("Issue #2: duration feedback")` block after the existing tests and did not edit any of them. It covers every case you listed. The AC5 test compares `BOREAL_BOOKINGS` against a `structuredClone` taken before the block runs, after running all the calls.

**For the reviewer to check**
- **Length check:** In `validateAndParse`, the too-long check now comes before the `<= 0` check. Order is not an issue there, because the two ranges don't overlap.
- **`TOO_LONG` branch:** The `case "TOO_LONG"` branch in `checkRequest` still returns the generic message. It can't be reached, because validation catches long durations first.
- **String input:** A string input such as `"121"` goes through `parseDuration`, so it also gets the new message.
- **Test count:** AGENTS.md says 53 tests at baseline, but the commit message says 86. Expect 86 plus 6 new tests, 92 in total.
- **Typecheck and lint:** Please run `npm run typecheck` and `npm run lint` along with the tests.