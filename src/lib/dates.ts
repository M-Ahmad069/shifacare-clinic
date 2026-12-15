// Pure date helpers. Dates are 'YYYY-MM-DD' strings, times 'HH:MM', both in clinic-local time.
// Calendar maths uses UTC Date objects so the server's own timezone never matters.
import { CLINIC_TIME, CLINIC_TODAY } from './config';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parse(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, n: number) {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** ISO weekday: 1 = Monday ... 7 = Sunday */
export function isoWeekday(date: string) {
  const w = parse(date).getUTCDay();
  return w === 0 ? 7 : w;
}

export function dayName(date: string) {
  return DAY_NAMES[parse(date).getUTCDay()];
}

export const toMin = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** "Friday 18 December 2026" or "Friday 18 December 2026 at 11:00" */
export function formatLong(date: string, time?: string) {
  const d = parse(date);
  const s = `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return time ? `${s} at ${time}` : s;
}

/** "Fri 18 Dec" or "Fri 18 Dec 11:00" */
export function formatShort(date: string, time?: string) {
  const d = parse(date);
  const s = `${DAY_NAMES[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)}`;
  return time ? `${s} ${time}` : s;
}

/** Splits 'YYYY-MM-DD HH:MM' into its parts. */
export const splitStart = (start: string) => ({ date: start.slice(0, 10), time: start.slice(11, 16) });

/** True when date+time is not after the clinic's current moment. */
export function isPast(date: string, time: string) {
  return date < CLINIC_TODAY || (date === CLINIC_TODAY && toMin(time) <= toMin(CLINIC_TIME));
}

/**
 * The next `days` calendar days with the relative words people use for them
 * (English + Roman Urdu), so the AI can map "parson" / "next Monday" to an exact date.
 */
export function relativeCalendar(days = 21) {
  const rows: { date: string; label: string; words: string[] }[] = [];
  // "Friday" = the coming Friday (within 7 days); "next Friday" = the Friday of next calendar week (Mon-Sun).
  const nextMonday = addDays(CLINIC_TODAY, 8 - isoWeekday(CLINIC_TODAY));
  const nextSunday = addDays(nextMonday, 6);
  for (let i = 0; i < days; i++) {
    const date = addDays(CLINIC_TODAY, i);
    const name = dayName(date);
    const words: string[] = [];
    if (i === 0) words.push('today', 'aaj');
    if (i === 1) words.push('tomorrow', 'kal');
    if (i === 2) words.push('day after tomorrow', 'parson');
    if (i >= 1 && i <= 7) words.push(name);
    if (date >= nextMonday && date <= nextSunday) words.push(`next ${name}`);
    rows.push({ date, label: formatLong(date), words });
  }
  return rows;
}
