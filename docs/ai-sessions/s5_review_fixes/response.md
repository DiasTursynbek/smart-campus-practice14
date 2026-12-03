I made both changes, but nothing has been run, so none of it is verified. Please run `npx vitest run`, `npm run typecheck` and `npm run lint`.

**`src/p13/contract.ts`**
- **Booking count:** `tooLongResult` now computes `const bookings = Math.ceil(duration / MAX_BOOKING_MINUTES)`. The tail of the message becomes `` `or split it into ${bookings} bookings of at most ${MAX_BOOKING_MINUTES} minutes each.` ``. The count is always 2 or more here, so "bookings" is always plural. 121 reads "2 bookings" and 300 reads "3 bookings".
- **Guard in `validateAndParse`, before the `> MAX_BOOKING_MINUTES` check:**
  ```ts
  if (duration !== null && (!Number.isSafeInteger(duration) || duration > MINUTES_PER_DAY)) {
    return { error: validationResult("INVALID_DURATION") };
  }
  ```
  This covers `1e21`, the 400-digit string (which parses to `Infinity`), and anything above 1440. The 121 to 1440 range still gets the specific message.

**`src/p13/contract.test.ts`** (inside the "Issue #2: duration feedback" block only)
- I added six tests covering everything you listed.
- I did not change any existing assertion. The 121 and 150 checks still pass against the new wording, because "Shorten the booking by 1 minute or" and "by 30 minutes" are unchanged.
- The 1440 test also asserts `"1440 minutes"` and `"12 bookings"`. That is my addition beyond your list.

**For the reviewer to re-check**
- **Precedence:** the 08:00/121 and 23:00/121 results rely on the duration check running before the `PAST_START` and `INVALID_RANGE` checks. That is the current order, and I didn't change it.
- **Whitespace strings:** `parseDuration` trims whitespace, so `" 121 "` gets the specific message. I didn't add a test for that.
- **Negative numbers:** `-1e21` and similar are also not safe integers, so they now get the generic message. That matches the existing behaviour for negatives.
- **Other code that reads durations:** I didn't check whether any UI code or test elsewhere asserts the old "two bookings" wording. I only looked at `contract.test.ts`, so you may want to grep for it.
- **Test count:** AGENTS.md says to report the real count, and the total should be the previous 86 plus the new tests. I haven't confirmed the number.