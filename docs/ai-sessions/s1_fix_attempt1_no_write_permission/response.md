I couldn't make the change. Both Edit calls on `src/p13/contract.ts` were refused because write permission wasn't granted. I haven't changed any files, and I haven't tried the test file, since it would need the same permission.

I read `AGENTS.md`, `src/p13/contract.ts` and the structure of `src/p13/contract.test.ts`. This is what I would apply once writes are allowed:

**`src/p13/contract.ts`**
- Add `minutesLabel(n)`, which returns "1 minute" or "N minutes".
- Add `tooLongResult(duration)`, which returns `available: false`, `reasonCode: "INVALID_DURATION"` and `kind: "validation"`. Its message is `` `${minutesLabel(duration)} is longer than the ${MAX_BOOKING_MINUTES}-minute (${MAX_BOOKING_MINUTES / 60}-hour) limit. Shorten the booking by ${minutesLabel(duration - MAX_BOOKING_MINUTES)} or split it into two bookings.` ``
- In `validateAndParse`, split the duration check in two. A parsed integer above `MAX_BOOKING_MINUTES` returns `tooLongResult`. `null` or a value of 0 or below keeps the generic `validationResult("INVALID_DURATION")`.
- The check stays in the same position, so the order of the other validations is unchanged.
- `MESSAGES`, `checkAvailability`, `src/availability.ts` and `src/sampleData.ts` are not touched.
- The `TOO_LONG` branch in `checkRequest` can't be reached after validation, so it stays as it is.

**`src/p13/contract.test.ts`**
- Append a `describe("Issue #2: duration feedback")` block after line 123, with no existing tests edited.
- 121 minutes: `available` is false, `reasonCode` is `INVALID_DURATION`, `kind` is `validation`, and the message contains "121", "120-minute" and "1 minute".
- 150 minutes: the message contains "30 minutes".
- 0 minutes: the message equals `MESSAGES.INVALID_DURATION`.
- 120 minutes: the result is `AVAILABLE`.
- Decision re-tests: 10:30/60 gives `OVERLAP`; 12:00/60 with `roomBlocked` gives `ROOM_BLOCKED`; 15:00/30 and 13:00/60 give `AVAILABLE`.
- An AC5 test takes a `structuredClone` of `BOREAL_BOOKINGS` and runs all of the above. It then checks `toEqual` against the clone.

**For a reviewer to check**
- The "2-hour" figure is computed as `MAX_BOOKING_MINUTES / 60`. That reads correctly only while the limit is a whole number of hours.
- The existing tests run `.toBe(MESSAGES.INVALID_DURATION)` against the generic message for 0 and non-integers. Confirm none of them use a duration above 120.

Can you grant write access to `src/p13/contract.ts` and `src/p13/contract.test.ts`, or tell me if you'd rather apply the change a different way? I'll then make the edits as described.