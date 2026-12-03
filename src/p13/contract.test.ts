import { describe, it, expect } from "vitest";
import { BOREAL_BOOKINGS, MESSAGES, checkRequest, validateRequest } from "@/p13/contract";

const base = { currentTime: "09:00", bookings: BOREAL_BOOKINGS };

describe("P13 contract (Boreal Lab)", () => {
  it("uses only the two Boreal Lab bookings", () => {
    expect(BOREAL_BOOKINGS.map((b) => b.title)).toEqual(["Lab Session A", "Lab Session B"]);
  });

  it("T1: 12:00/60 is available", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 60 });
    expect(r).toEqual({ available: true, reasonCode: "AVAILABLE", message: MESSAGES.AVAILABLE, kind: "decision" });
  });

  it("T2: 10:30/60 overlaps", () => {
    const r = checkRequest({ ...base, startTime: "10:30", durationMinutes: 60 });
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe("OVERLAP");
    expect(r.kind).toBe("decision");
  });

  it("T3: blocked room", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 60, roomBlocked: true });
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe("ROOM_BLOCKED");
    expect(r.kind).toBe("decision");
  });

  it("T4: duration 0 is invalid", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 0 });
    expect(r.reasonCode).toBe("INVALID_DURATION");
    expect(r.kind).toBe("validation");
    expect(r.available).toBe(false);
  });

  it("T5: duration 121 is invalid", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 121 });
    expect(r.reasonCode).toBe("INVALID_DURATION");
    expect(r.kind).toBe("validation");
  });

  it("T6: past start", () => {
    const r = checkRequest({ ...base, startTime: "08:30", durationMinutes: 30 });
    expect(r.reasonCode).toBe("PAST_START");
    expect(r.kind).toBe("validation");
  });

  it("T7: adjacent to Lab Session A is available", () => {
    const r = checkRequest({ ...base, startTime: "11:00", durationMinutes: 60 });
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe("AVAILABLE");
  });

  it("T8: bookings are not mutated", () => {
    const before = JSON.parse(JSON.stringify(BOREAL_BOOKINGS));
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 60 });
    checkRequest({ ...base, startTime: "10:30", durationMinutes: 60 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 60, roomBlocked: true });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 0 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 121 });
    checkRequest({ ...base, startTime: "08:30", durationMinutes: 30 });
    checkRequest({ ...base, startTime: "11:00", durationMinutes: 60 });
    expect(BOREAL_BOOKINGS).toEqual(before);
  });

  it("accepts exactly 120 minutes", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 120 });
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe("AVAILABLE");
  });
});

describe("P13 validation", () => {
  it("defaults currentTime to 09:00 and roomBlocked to false", () => {
    expect(checkRequest({ startTime: "09:00", durationMinutes: 30 }).reasonCode).toBe("PAST_START");
    expect(checkRequest({ startTime: "12:00", durationMinutes: 30 }).reasonCode).toBe("AVAILABLE");
  });

  it("rejects empty, non-integer and negative durations", () => {
    for (const d of ["", "   ", "abc", "30.5", 30.5, -10, null, undefined, NaN]) {
      expect(checkRequest({ ...base, startTime: "12:00", durationMinutes: d }).reasonCode).toBe("INVALID_DURATION");
    }
  });

  it("accepts a numeric string duration", () => {
    expect(validateRequest({ ...base, startTime: "12:00", durationMinutes: "60" })).toBeNull();
  });

  it("rejects missing or malformed start time", () => {
    for (const s of ["", "25:00", "12:75", "noon", null, undefined]) {
      expect(checkRequest({ ...base, startTime: s, durationMinutes: 30 }).reasonCode).toBe("INVALID_TIME");
    }
  });

  it("rejects a request ending after 24:00", () => {
    const r = checkRequest({ ...base, startTime: "23:30", durationMinutes: 60 });
    expect(r.reasonCode).toBe("INVALID_RANGE");
    expect(r.kind).toBe("validation");
  });

  it("allows a request ending exactly at 24:00", () => {
    expect(checkRequest({ ...base, startTime: "23:00", durationMinutes: 60 }).reasonCode).toBe("AVAILABLE");
  });

  it("start equal to current time is a past start", () => {
    expect(checkRequest({ ...base, startTime: "09:00", durationMinutes: 30 }).reasonCode).toBe("PAST_START");
  });

  it("validation takes precedence over blocked room", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 0, roomBlocked: true });
    expect(r.reasonCode).toBe("INVALID_DURATION");
  });

  it("touching the end of Lab Session B is not an overlap", () => {
    expect(checkRequest({ ...base, startTime: "15:00", durationMinutes: 30 }).reasonCode).toBe("AVAILABLE");
    expect(checkRequest({ ...base, startTime: "13:00", durationMinutes: 60 }).reasonCode).toBe("AVAILABLE");
  });

  it("every code has a message", () => {
    for (const m of Object.values(MESSAGES)) expect(m.length).toBeGreaterThan(0);
  });
});

describe("Issue #2: duration feedback", () => {
  const snapshot = structuredClone(BOREAL_BOOKINGS);

  it("121 minutes names the duration, the limit and the fix", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 121 });
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe("INVALID_DURATION");
    expect(r.kind).toBe("validation");
    expect(r.message).toContain("121");
    expect(r.message).toContain("120-minute");
    expect(r.message).toContain("Shorten the booking by 1 minute or");
    expect(r.message).not.toContain("by 1 minutes");
  });

  it("150 minutes says to shorten by 30 minutes (plural)", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 150 });
    expect(r.reasonCode).toBe("INVALID_DURATION");
    expect(r.kind).toBe("validation");
    expect(r.message).toContain("Shorten the booking by 30 minutes");
  });

  it("0 minutes keeps the generic message", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 0 });
    expect(r.reasonCode).toBe("INVALID_DURATION");
    expect(r.message).toBe(MESSAGES.INVALID_DURATION);
  });

  it("120 minutes is accepted", () => {
    const r = checkRequest({ ...base, startTime: "12:00", durationMinutes: 120 });
    expect(r.reasonCode).toBe("AVAILABLE");
  });

  it("other decisions are unchanged", () => {
    expect(checkRequest({ ...base, startTime: "10:30", durationMinutes: 60 }).reasonCode).toBe("OVERLAP");
    expect(
      checkRequest({ ...base, startTime: "12:00", durationMinutes: 60, roomBlocked: true }).reasonCode
    ).toBe("ROOM_BLOCKED");
    expect(checkRequest({ ...base, startTime: "15:00", durationMinutes: 30 }).reasonCode).toBe("AVAILABLE");
    expect(checkRequest({ ...base, startTime: "13:00", durationMinutes: 60 }).reasonCode).toBe("AVAILABLE");
  });

  it("AC5: Boreal Lab bookings are not mutated", () => {
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 121 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 150 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 0 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 120 });
    checkRequest({ ...base, startTime: "10:30", durationMinutes: 60 });
    checkRequest({ ...base, startTime: "12:00", durationMinutes: 60, roomBlocked: true });
    checkRequest({ ...base, startTime: "15:00", durationMinutes: 30 });
    checkRequest({ ...base, startTime: "13:00", durationMinutes: 60 });
    expect(BOREAL_BOOKINGS).toEqual(snapshot);
  });
});
