import { checkAvailability } from "@/availability";
import { SAMPLE_BOOKINGS, SAMPLE_ROOMS } from "@/sampleData";
import { labelToMinutes, MAX_BOOKING_MINUTES, MINUTES_PER_DAY } from "@/timeUtils";
import type { Booking, Room } from "@/types";

// ---- Fixtures (read from the existing sample data, never modified) ----
const boreal = SAMPLE_ROOMS.find((r) => r.id === "r2");
if (!boreal) throw new Error("Boreal Lab (r2) is missing from the sample data.");

export const BOREAL_LAB: Room = boreal;
export const BOREAL_BOOKINGS: Booking[] = SAMPLE_BOOKINGS.filter((b) => b.roomId === BOREAL_LAB.id);

// ---- Contract types ----
export type ValidationCode = "INVALID_TIME" | "INVALID_DURATION" | "INVALID_RANGE" | "PAST_START";
export type DecisionCode = "AVAILABLE" | "OVERLAP" | "ROOM_BLOCKED";
export type P13ReasonCode = ValidationCode | DecisionCode;

export interface RequestInput {
  currentTime?: string; // HH:MM, default "09:00"
  startTime: string | null | undefined; // HH:MM
  durationMinutes: number | string | null | undefined; // integer minutes
  roomBlocked?: boolean; // default false
  bookings?: Booking[]; // default: Boreal Lab fixed bookings
}

export interface RequestResult {
  available: boolean;
  reasonCode: P13ReasonCode;
  message: string;
  kind: "validation" | "decision";
}

export const DEFAULT_CURRENT_TIME = "09:00";

export const MESSAGES: Record<P13ReasonCode, string> = {
  INVALID_TIME: "Enter a valid start time in HH:MM format (for example 12:00).",
  INVALID_DURATION: `Enter a whole number of minutes greater than 0 and at most ${MAX_BOOKING_MINUTES}.`,
  INVALID_RANGE: "The booking would end after 24:00. Choose an earlier start or a shorter duration.",
  PAST_START: "The start time must be later than the current time.",
  OVERLAP: "Unavailable: this time overlaps an existing booking.",
  ROOM_BLOCKED: "Unavailable: the room is blocked for maintenance.",
  AVAILABLE: "Available: the room is free for the requested time.",
};

function validationResult(code: ValidationCode): RequestResult {
  return { available: false, reasonCode: code, message: MESSAGES[code], kind: "validation" };
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Specific feedback for a whole-number duration above the booking limit. */
function tooLongResult(duration: number): RequestResult {
  const excess = duration - MAX_BOOKING_MINUTES;
  const limitHours = MAX_BOOKING_MINUTES / 60;
  const bookings = Math.ceil(duration / MAX_BOOKING_MINUTES);
  return {
    available: false,
    reasonCode: "INVALID_DURATION",
    message:
      `${plural(duration, "minute")} is longer than the ${MAX_BOOKING_MINUTES}-minute ` +
      `(${limitHours}-hour) limit. Shorten the booking by ${plural(excess, "minute")} ` +
      `or split it into ${bookings} bookings of at most ${MAX_BOOKING_MINUTES} minutes each.`,
    kind: "validation",
  };
}

function parseDuration(value: RequestInput["durationMinutes"]): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

interface Parsed {
  start: number;
  duration: number;
  current: number;
}

/** Validation only. Returns an error result, or null when the input is valid. */
export function validateRequest(input: RequestInput): RequestResult | null {
  return validateAndParse(input).error;
}

function validateAndParse(
  input: RequestInput
): { error: RequestResult; parsed?: undefined } | { error: null; parsed: Parsed } {
  const current = labelToMinutes(input.currentTime ?? DEFAULT_CURRENT_TIME);
  const start = typeof input.startTime === "string" ? labelToMinutes(input.startTime) : null;
  if (start === null || current === null) return { error: validationResult("INVALID_TIME") };

  const duration = parseDuration(input.durationMinutes);
  // Never echo huge or unsafe numbers (e.g. 1e21, or a 400-digit string that parses to Infinity).
  if (duration !== null && (!Number.isSafeInteger(duration) || duration > MINUTES_PER_DAY)) {
    return { error: validationResult("INVALID_DURATION") };
  }
  if (duration !== null && duration > MAX_BOOKING_MINUTES) return { error: tooLongResult(duration) };
  if (duration === null || duration <= 0) {
    return { error: validationResult("INVALID_DURATION") };
  }
  if (start + duration > MINUTES_PER_DAY) return { error: validationResult("INVALID_RANGE") };
  if (start <= current) return { error: validationResult("PAST_START") };

  return { error: null, parsed: { start, duration, current } };
}

/** Validation first, then the existing rule engine for ROOM_BLOCKED / OVERLAP / AVAILABLE. */
export function checkRequest(input: RequestInput): RequestResult {
  const { error, parsed } = validateAndParse(input);
  if (error) return error;

  const room: Room = { ...BOREAL_LAB, blocked: input.roomBlocked ?? false }; // copy, fixture untouched
  const decision = checkAvailability(
    room,
    parsed.start,
    parsed.start + parsed.duration,
    parsed.current,
    input.bookings ?? BOREAL_BOOKINGS
  );

  switch (decision.code) {
    case "AVAILABLE":
    case "OVERLAP":
    case "ROOM_BLOCKED":
      return {
        available: decision.code === "AVAILABLE",
        reasonCode: decision.code,
        message: MESSAGES[decision.code],
        kind: "decision",
      };
    case "TOO_LONG":
      return validationResult("INVALID_DURATION");
    case "INVALID_RANGE":
    case "INVALID_TIME":
    case "PAST_START":
      return validationResult(decision.code);
    default:
      // NO_ROOM cannot happen here (a room is always passed).
      return validationResult("INVALID_RANGE");
  }
}
