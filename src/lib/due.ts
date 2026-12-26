/** Date maths for A-check due dates, done in UTC so the server and the visitor agree. */

/** YYYY-MM-DD for `offsetDays` from `now`'s UTC date. */
export function isoDay(now: Date, offsetDays: number): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
  return d.toISOString().slice(0, 10);
}

/** Whole days from today's UTC date to a YYYY-MM-DD date. Negative means the date has passed. */
export function daysUntil(dateISO: string, now: Date = new Date()): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  const due = Date.UTC(y, m - 1, d);
  const [ty, tm, td] = isoDay(now, 0).split("-").map(Number);
  return Math.round((due - Date.UTC(ty, tm - 1, td)) / 86400000);
}

/** The words for a due distance. Never a bare negative number, never "0 days" for tomorrow. */
export function dueLabel(days: number): { text: string; overdue: boolean; urgent: boolean } {
  if (days < 0) {
    const n = Math.abs(days);
    return { text: `overdue by ${n} ${n === 1 ? "day" : "days"}`, overdue: true, urgent: true };
  }
  if (days === 0) return { text: "due today", overdue: false, urgent: true };
  if (days === 1) return { text: "due tomorrow", overdue: false, urgent: false };
  return { text: `due in ${days} days`, overdue: false, urgent: false };
}
