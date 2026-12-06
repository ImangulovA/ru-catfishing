import { z } from "zod";

const STORAGE_KEY = "games_preview_v1";

const entrySchema = z.object({
  finished: z.boolean(),
  state: z.json(),
  summary: z.string(),
});

const progressSchema = z.object({
  days: z.record(z.string(), z.record(z.string(), entrySchema)),
  rulesSeen: z.array(z.string()),
});

/** What the player did on one day of one game. */
export type DayEntry = z.infer<typeof entrySchema>;
/** Progress in every game other than Которыб, kept in this browser. */
export type Progress = z.infer<typeof progressSchema>;

/**
 * Creates the progress of a first-time visitor.
 *
 * @returns Empty progress.
 */
export function emptyProgress(): Progress {
  return { days: {}, rulesSeen: [] };
}

/**
 * Reads the saved progress from this browser.
 *
 * @returns Saved progress, or empty progress when nothing valid is saved.
 */
export function loadProgress(): Progress {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = progressSchema.safeParse(JSON.parse(saved));
      if (parsed.success) {
        return parsed.data;
      }
    }
  } catch {
    return emptyProgress();
  }
  return emptyProgress();
}

/**
 * Saves the progress in this browser; private mode silently keeps it in memory only.
 *
 * @param progress - Progress to save.
 */
export function saveProgress(progress: Readonly<Progress>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* Storage is unavailable: the game still works for this visit. */
  }
}

/**
 * Finds what the player did on a day of a game.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param day - Day index.
 * @returns The entry, or null when the day was never opened.
 */
export function entryOf(progress: Readonly<Progress>, game: string, day: number): DayEntry | null {
  return progress.days[game]?.[String(day)] ?? null;
}

/**
 * Stores what the player did on a day of a game.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param day - Day index.
 * @param entry - The entry, or null to forget the day.
 * @returns New progress.
 */
export function withEntry(
  progress: Readonly<Progress>,
  game: string,
  day: number,
  entry: DayEntry | null,
): Progress {
  const key = String(day);
  const kept = Object.entries(progress.days[game] ?? {}).filter(([saved]) => saved !== key);
  const days = Object.fromEntries(entry === null ? kept : [...kept, [key, entry]]);
  return { ...progress, days: { ...progress.days, [game]: days } };
}

/**
 * Counts the finished days in a row ending today (or yesterday, when today is not finished yet).
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param today - Today's day index.
 * @returns Length of the current streak.
 */
export function streakOf(progress: Readonly<Progress>, game: string, today: number): number {
  let day = entryOf(progress, game, today)?.finished === true ? today : today - 1;
  let streak = 0;
  while (entryOf(progress, game, day)?.finished === true) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
