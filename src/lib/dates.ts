export type RangeMode = "today" | "week" | "month" | "custom";
export type DateRange = { mode: RangeMode; from: Date; to: Date };

const MS_DAY = 86_400_000;

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

// Week = Monday → Sunday
export function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7; // Mon=0 … Sun=6
  x.setDate(x.getDate() - day);
  return x;
}
export function endOfWeek(d: Date): Date {
  const s = startOfWeek(d);
  return endOfDay(new Date(s.getTime() + 6 * MS_DAY));
}

export function startOfMonth(d: Date): Date {
  return startOfDay(new Date(d.getFullYear(), d.getMonth(), 1));
}
export function endOfMonth(d: Date): Date {
  return endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function eachDay(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  let cur = startOfDay(from);
  const end = startOfDay(to);
  while (cur <= end) {
    out.push(cur);
    cur = new Date(cur.getTime() + MS_DAY);
  }
  return out;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.max(1, Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / MS_DAY) + 1);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDay(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function fmtDayYear(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtRange(from: Date, to: Date): string {
  const sameYear = from.getFullYear() === to.getFullYear();
  return `${fmtDay(from)}${sameYear ? "" : " " + from.getFullYear()} – ${fmtDayYear(to)}`;
}

export function presetRange(mode: RangeMode, ref = new Date()): DateRange {
  if (mode === "today") return { mode, from: startOfDay(ref), to: endOfDay(ref) };
  if (mode === "month") return { mode, from: startOfMonth(ref), to: endOfMonth(ref) };
  return { mode: "week", from: startOfWeek(ref), to: endOfWeek(ref) };
}
