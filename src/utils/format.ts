import { countSets, formatWeight, fromKg, parseDate, type BulkLog } from '@/db/helpers';
import { MUSCLES, type BenchTick, type MuscleId, type PRRecord, type Unit } from '@/db/schema';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
/** Column headings for calendars, which start on Monday. */
export const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** "Dec 19" */
export function formatMonthDay(date: string): string {
  const day = parseDate(date);
  return `${MONTHS[day.getMonth()].slice(0, 3)} ${day.getDate()}`;
}

/** "Sat, Dec 19" */
export function formatShortDate(date: string): string {
  return `${WEEKDAYS[parseDate(date).getDay()].slice(0, 3)}, ${formatMonthDay(date)}`;
}

/** "Saturday, Dec 19" */
export function formatLongDate(date: string): string {
  return `${WEEKDAYS[parseDate(date).getDay()]}, ${formatMonthDay(date)}`;
}

/** "Dec 19, 2026" */
export function formatFullDate(date: string): string {
  return `${formatMonthDay(date)}, ${date.slice(0, 4)}`;
}

/** "Today", "Tomorrow" or "In 4d" */
export function formatDaysUntil(days: number): string {
  if (days === 0) return 'Today';
  return days === 1 ? 'Tomorrow' : `In ${days}d`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** "+18", "-3" or "0". Pass `digits` for decimals. */
export function formatSigned(value: number, digits = 0): string {
  const text = Math.abs(value).toFixed(digits);
  if (Number(text) === 0) return text;
  return `${value > 0 ? '+' : '-'}${text}`;
}

/** Volume, shortened when large: "650 kg", "14.2t" or "31.3k lbs". */
export function formatVolume(volumeKg: number, unit: Unit): string {
  if (unit === 'kg') {
    return volumeKg >= 1000 ? `${(volumeKg / 1000).toFixed(1)}t` : `${formatNumber(volumeKg)} kg`;
  }
  const pounds = fromKg(volumeKg, 'lbs');
  return pounds >= 10_000 ? `${(pounds / 1000).toFixed(1)}k lbs` : `${formatNumber(pounds)} lbs`;
}

export function formatMuscles(muscles: MuscleId[], separator = ' • '): string {
  return muscles.length > 0
    ? muscles.map((muscle) => MUSCLES[muscle].label).join(separator)
    : 'Full Body';
}

export function formatGreeting(now = new Date()): string {
  const hour = now.getHours();
  return hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
}

/** The message after logging many sets at once. */
export function formatBulkLog({ draft, entryIds, prs }: BulkLog): string {
  const { done, total } = countSets(draft.exercises);
  const sets =
    done === total
      ? 'Whole workout logged'
      : `Logged ${entryIds.length} ${entryIds.length === 1 ? 'set' : 'sets'}`;
  return prs > 0 ? `${sets} • ${prs} ${prs === 1 ? 'PR' : 'PRs'}` : sets;
}

/** The message after taking logged sets back. */
export function formatBulkUndo(count: number): string {
  return `${count} ${count === 1 ? 'set' : 'sets'} no longer logged`;
}

/** "Tick 2 • 30°", or null if the tick isn't on the bench any more. */
export function formatTick(ticks: BenchTick[], id: string | null): string | null {
  const index = ticks.findIndex((tick) => tick.id === id);
  return index === -1 ? null : `Tick ${index} • ${ticks[index].degrees}°`;
}

/** "PR +2.5 kg" or "PR +2 reps" */
export function formatPR(pr: PRRecord, unit: Unit, isTimed: boolean): string {
  if (pr.kind === 'weight') return `PR +${formatWeight(pr.improvement, unit)}`;
  return `PR +${pr.improvement} ${isTimed ? 'sec' : pr.improvement === 1 ? 'rep' : 'reps'}`;
}

const CM_PER_INCH = 2.54;

export function toFeetAndInches(cm: number): { feet: number; inches: number } {
  const total = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

export function fromFeetAndInches(feet: number, inches: number): number {
  return (feet * 12 + inches) * CM_PER_INCH;
}

export function formatHeight(cm: number, unit: Unit): string {
  if (unit === 'kg') return `${Math.round(cm)} cm`;
  const { feet, inches } = toFeetAndInches(cm);
  return `${feet}′${inches}″`;
}

/** Reads a typed number. Accepts a decimal comma. Null if it isn't a number. */
export function parseNumber(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) ? value : null;
}
