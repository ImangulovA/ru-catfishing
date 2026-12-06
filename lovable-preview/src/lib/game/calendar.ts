import { z } from "zod";

const MS_PER_DAY = 86_400_000;

/** Calendar date of a game's day 0. */
export interface Anchor {
  /** Full year. */
  year: number;
  /** Month, 0 for January. */
  month: number;
  /** Day of the month. */
  day: number;
}

/** Day 0 of Которыб: 30 June 2026, as in the original project. */
export const KOTORYB_ANCHOR: Anchor = { day: 30, month: 5, year: 2026 };
/** First day shown in the archive and the day table. */
export const FIRST_DAY = 0;
/** Last day that has articles prepared. */
export const LAST_BUILT_DAY = 271;

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

/**
 * Counts whole local calendar days from a game's day 0 to a moment.
 *
 * @param anchor - Date of day 0.
 * @param now - Moment in ms since epoch.
 * @returns Day index, negative before day 0.
 */
export function dayIndexSince(anchor: Readonly<Anchor>, now: number): number {
  const today = new Date(now);
  const start = new Date(anchor.year, anchor.month, anchor.day).getTime();
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.round((midnight - start) / MS_PER_DAY);
}

/**
 * Finds the calendar date of a day of a game.
 *
 * @param anchor - Date of day 0.
 * @param index - Day index.
 * @returns Local date of that day.
 */
export function dateSince(anchor: Readonly<Anchor>, index: number): Date {
  return new Date(anchor.year, anchor.month, anchor.day + index);
}

/**
 * Finds the Которыб day that is playable now: today's, or the last prepared one.
 *
 * @param now - Moment in ms since epoch.
 * @returns Day index.
 */
export function currentDay(now: number): number {
  return Math.min(LAST_BUILT_DAY, Math.max(FIRST_DAY, dayIndexSince(KOTORYB_ANCHOR, now)));
}

/**
 * Turns a day asked for in the address into a day that may be played: future days fall back to today.
 *
 * @param requested - Day from the address, if any.
 * @param now - Moment in ms since epoch.
 * @returns Day index to show.
 */
export function resolveDay(requested: number | undefined, now: number): number {
  const today = currentDay(now);
  if (
    requested === undefined ||
    !Number.isInteger(requested) ||
    requested < FIRST_DAY ||
    requested > today
  ) {
    return today;
  }
  return requested;
}

/**
 * Formats the date of a Которыб day.
 *
 * @param index - Day index.
 * @returns Text such as «5 декабря 2026».
 */
export function formatDay(index: number): string {
  const date = dateSince(KOTORYB_ANCHOR, index);
  return `${String(date.getDate())} ${MONTHS[date.getMonth()] ?? ""} ${String(date.getFullYear())}`;
}

const dayParam = z.union([
  z.number().int(),
  z
    .string()
    .regex(/^-?\d+$/u)
    .transform(Number),
]);

/** The optional `day` parameter of an address; anything that is not a whole number is ignored. */
export const daySearchSchema = z
  .object({ day: z.unknown().optional() })
  .transform(({ day }): { day?: number } => {
    const parsed = dayParam.safeParse(day);
    return parsed.success ? { day: parsed.data } : {};
  });

/** One day cell of an archive calendar. */
export interface ArchiveDay {
  /** Day index of the game. */
  index: number;
  /** Day of the month. */
  date: number;
}

/** One month of an archive calendar. */
export interface ArchiveMonth {
  /** First day of the month, for the heading. */
  first: Date;
  /** Weeks from Monday to Sunday; null for a cell outside the month or outside the game's days. */
  weeks: Array<Array<ArchiveDay | null>>;
}

const WEEK = 7;

/**
 * Lays every day of a game, from day 0 to today, out as month calendars, newest month first.
 *
 * @param anchor - Date of day 0.
 * @param today - Today's day index.
 * @returns Months with weeks that start on Monday.
 */
export function archiveMonths(anchor: Readonly<Anchor>, today: number): Array<ArchiveMonth> {
  const months: Array<ArchiveMonth> = [];
  for (let index = 0; index <= today; index += 1) {
    const date = dateSince(anchor, index);
    let month = months.at(-1);
    if (
      month?.first.getMonth() !== date.getMonth() ||
      month.first.getFullYear() !== date.getFullYear()
    ) {
      month = { first: new Date(date.getFullYear(), date.getMonth(), 1), weeks: [] };
      months.push(month);
    }
    const column = (date.getDay() + WEEK - 1) % WEEK;
    let week = month.weeks.at(-1);
    if (week === undefined || column === 0 || week[column] !== null) {
      week = Array.from({ length: WEEK }, () => null);
      month.weeks.push(week);
    }
    week[column] = { date: date.getDate(), index };
  }
  return months.toReversed();
}
