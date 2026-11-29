/**
 * Date helpers. `nextActionDueOn` is sent as a calendar date (YYYY-MM-DD),
 * which the API stores as midnight UTC. Show those values in UTC so the date
 * doesn't shift by a day in other time zones.
 */

const DATE_FMT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
const DATETIME_FMT: Intl.DateTimeFormatOptions = { ...DATE_FMT, hour: "2-digit", minute: "2-digit" };
const TIME_FMT: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

function parse(iso: string | undefined | null): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

const isUtcMidnight = (d: Date) =>
  d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;

export function formatDate(iso: string | undefined | null): string {
  const d = parse(iso);
  if (!d) return "-";
  return d.toLocaleDateString("en-GB", isUtcMidnight(d) ? { ...DATE_FMT, timeZone: "UTC" } : DATE_FMT);
}

export function formatDateTime(iso: string | undefined | null): string {
  const d = parse(iso);
  return d ? d.toLocaleString("en-GB", DATETIME_FMT) : "-";
}

export function formatTime(iso: string | undefined | null): string {
  const d = parse(iso);
  return d ? d.toLocaleTimeString("en-GB", TIME_FMT) : "-";
}

/** Local calendar date as YYYY-MM-DD, for `<input type="date">` values. */
export function toDateInputValue(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Calendar date of a due value, as YYYY-MM-DD (UTC for midnight-UTC values, as above). */
function dueDay(d: Date): string {
  return isUtcMidnight(d) ? d.toISOString().slice(0, 10) : toDateInputValue(d);
}

/**
 * Short text describing a due date relative to today, e.g. "Due today".
 * Only describes timing. Whether a referral is overdue comes from the backend's `isOverdue`.
 */
export function describeDue(iso: string | undefined | null, today: Date = new Date()): string | null {
  const d = parse(iso);
  if (!d) return null;
  const days = Math.round((Date.parse(dueDay(d)) - Date.parse(toDateInputValue(today))) / 86_400_000);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  if (days === -1) return "Was due yesterday";
  return `Was due ${-days} days ago`;
}
