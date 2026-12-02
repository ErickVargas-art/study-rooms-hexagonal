import { InvalidDateTimeError } from './errors.js';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

/** Validates a calendar date (YYYY-MM-DD). */
export function parseDate(value: string): string {
  const text = value.trim();
  const match = DATE_PATTERN.exec(text);
  if (!match) {
    throw new InvalidDateTimeError(`La fecha "${value}" no es válida. Use el formato AAAA-MM-DD.`);
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new InvalidDateTimeError(`La fecha "${value}" no existe en el calendario.`);
  }
  return text;
}

/** Converts a time of day (HH:MM) to minutes since midnight. */
export function parseTime(value: string): number {
  const match = TIME_PATTERN.exec(value.trim());
  const hours = match ? Number(match[1]) : NaN;
  const minutes = match ? Number(match[2]) : NaN;
  if (!match || hours > 23 || minutes > 59) {
    throw new InvalidDateTimeError(`La hora "${value}" no es válida. Use el formato HH:MM.`);
  }
  return hours * 60 + minutes;
}

/** Minutes since midnight as HH:MM. */
export function formatTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Local date (YYYY-MM-DD) and minutes since midnight of a moment. */
export function splitMoment(moment: Date): { date: string; minutes: number } {
  const y = moment.getFullYear();
  const m = String(moment.getMonth() + 1).padStart(2, '0');
  const d = String(moment.getDate()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, minutes: moment.getHours() * 60 + moment.getMinutes() };
}
