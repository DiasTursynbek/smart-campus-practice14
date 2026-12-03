import { useState } from "react";
import { BOREAL_BOOKINGS, DEFAULT_CURRENT_TIME, RequestResult, checkRequest } from "@/p13/contract";
import { minutesToLabel } from "@/timeUtils";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-200";
const labelClass = "mb-1 block text-xs font-medium text-slate-600";

function statusView(r: RequestResult) {
  if (r.kind === "validation") {
    return { title: "Invalid input", style: "border-amber-300 bg-amber-50 text-amber-900" };
  }
  return r.available
    ? { title: "Available", style: "border-emerald-300 bg-emerald-50 text-emerald-900" }
    : { title: "Unavailable", style: "border-rose-300 bg-rose-50 text-rose-900" };
}

function P13App() {
  const [currentTime, setCurrentTime] = useState(DEFAULT_CURRENT_TIME);
  const [startTime, setStartTime] = useState("12:00");
  const [duration, setDuration] = useState("60");
  const [roomBlocked, setRoomBlocked] = useState(false);
  const [result, setResult] = useState<RequestResult | null>(null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(checkRequest({ currentTime, startTime, durationMinutes: duration, roomBlocked }));
  };

  const view = result ? statusView(result) : null;
  const sortedBookings = [...BOREAL_BOOKINGS].sort((a, b) => a.start - b.start);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <h1 className="text-lg font-bold leading-tight">Smart Campus Room Availability — Boreal Lab</h1>
          <p className="text-xs text-slate-500">Choose a future start time and a duration to see if the room is free.</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="p13-current">Current time</label>
              <input id="p13-current" type="time" value={currentTime} onChange={(e) => setCurrentTime(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="p13-start">Start time</label>
              <input id="p13-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="p13-duration">Duration (minutes)</label>
              <input
                id="p13-duration"
                type="number"
                inputMode="numeric"
                step={1}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700" htmlFor="p13-blocked">
            <input
              id="p13-blocked"
              type="checkbox"
              checked={roomBlocked}
              onChange={(e) => setRoomBlocked(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Room blocked (maintenance)
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300 sm:w-auto"
          >
            Check availability
          </button>
        </form>

        <section aria-label="Result">
          <div role="status" className={`rounded-xl border p-4 ${view ? view.style : "border-slate-200 bg-white text-slate-500"}`}>
            {result && view ? (
              <>
                <p className="text-base font-bold">{view.title}</p>
                <p className="mt-1 text-xs">
                  Reason code: <span className="font-mono font-semibold">{result.reasonCode}</span>
                </p>
                <p className="mt-1 break-words text-sm">{result.message}</p>
              </>
            ) : (
              <p className="text-sm">Press “Check availability” to see the result.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Existing bookings for Boreal Lab</h2>
          <ul className="space-y-2">
            {sortedBookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="font-medium text-slate-700">{b.title}</span>
                <span className="text-slate-500">
                  {minutesToLabel(b.start)} – {minutesToLabel(b.end)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <p className="pb-6 text-center text-xs text-slate-400">Read-only checker — no bookings are created or modified.</p>
      </main>
    </div>
  );
}

export default P13App;
