import { z } from "zod";

import { PUZZLES_PER_DAY } from "./day";

const STORAGE_KEY = "kotoryb_preview_v2";
const MS_PER_DAY = 86_400_000;
const HALF_POINT = 0.5;
const PAD = 2;
const RECENT_DAYS = 7;

/** Points from which a day counts as a great result and is celebrated. */
export const GREAT_SCORE = 8;

const resultSchema = z.enum(["win", "half", "lose", "skip"]);
const recordSchema = z.object({
  guesses: z.array(z.string()),
  live: z.boolean(),
  results: z.array(resultSchema.nullable()),
});
const playerSchema = z.object({
  days: z.record(z.string(), recordSchema),
  playedDates: z.array(z.string()),
  rulesSeen: z.boolean(),
  snoozedAt: z.number().nullable(),
  user: z.object({ email: z.string(), name: z.string() }).nullable(),
});

export type Result = z.infer<typeof resultSchema>;
/** What the player did on one day of the game. */
export type DayRecord = z.infer<typeof recordSchema>;
export type Player = z.infer<typeof playerSchema>;

/** Score of one finished day. */
export interface DayScore {
  /** Day index. */
  index: number;
  /** Points earned. */
  points: number;
  /** Number of articles. */
  size: number;
  /** Whether it was played on its own date rather than from the archive. */
  live: boolean;
}

export interface Stats {
  /** Finished days. */
  finished: number;
  /** Finished days in a row up to today; an unfinished today does not break it. */
  streak: number;
  /** Longest run of finished days in a row. */
  maxStreak: number;
  /** Average points per finished day. */
  average: number;
  /** Average points over the seven most recent finished days. */
  average7: number;
  /** Best score. */
  best: number;
  /** Day with the best score, earliest on a tie. */
  bestDay: DayScore | null;
  /** Day with the worst score, earliest on a tie. */
  worstDay: DayScore | null;
  /** Days with every article guessed. */
  perfect: number;
  /** Articles guessed. */
  wins: number;
  /** Articles claimed for ½ point. */
  halves: number;
  /** Articles missed or skipped. */
  misses: number;
  /** Articles in finished days. */
  answers: number;
  /** Days finished on their own date. */
  onDate: number;
  /** Days finished later, from the archive. */
  later: number;
  /** Finished days, oldest first. */
  days: Array<DayScore>;
}

/**
 * Formats a local calendar date as a sortable key.
 *
 * @param time - Time in ms since epoch.
 * @returns Key such as 2026-12-05.
 */
export function dateKey(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(PAD, "0");
  const day = String(date.getDate()).padStart(PAD, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/**
 * Creates the state of a first-time player.
 *
 * @returns Empty player state.
 */
export function newPlayer(): Player {
  return { days: {}, playedDates: [], rulesSeen: false, snoozedAt: null, user: null };
}

/**
 * Creates the record of a day nobody has touched yet.
 *
 * @param live - Whether the day is being played on its own date.
 * @returns Empty record.
 */
export function emptyRecord(live: boolean): DayRecord {
  return {
    guesses: Array.from({ length: PUZZLES_PER_DAY }, () => ""),
    live,
    results: Array.from({ length: PUZZLES_PER_DAY }, () => null),
  };
}

/**
 * Finds what the player did on a day.
 *
 * @param player - Player state.
 * @param index - Day index.
 * @returns The saved record, or null when the day was never opened.
 */
export function recordOf(player: Readonly<Player>, index: number): DayRecord | null {
  return player.days[String(index)] ?? null;
}

/**
 * Reads the saved player from this browser.
 *
 * @returns Saved state, or a first-time player when nothing valid is saved.
 */
export function loadPlayer(): Player {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      return newPlayer();
    }
    const parsed = playerSchema.safeParse(JSON.parse(saved));
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    return newPlayer();
  }
  return newPlayer();
}

/**
 * Saves the player in this browser; private mode silently keeps it in memory only.
 *
 * @param player - State to save.
 */
export function savePlayer(player: Readonly<Player>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
  } catch {
    /* Storage is unavailable: the game still works for this visit. */
  }
}

/**
 * Scores a day: 1 per correct answer, ½ per self-claimed one.
 *
 * @param results - Outcome of each puzzle.
 * @returns Points.
 */
export function pointsOf(results: ReadonlyArray<Result | null>): number {
  let points = 0;
  for (const result of results) {
    if (result === "win") {
      points += 1;
    } else if (result === "half") {
      points += HALF_POINT;
    }
  }
  return points;
}

/**
 * Formats points the Russian way.
 *
 * @param points - Points, whole or with a half.
 * @returns Text such as 7 or 7,5.
 */
export function formatPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(1).replace(".", ",");
}

/**
 * Tells whether every puzzle of a day has an outcome.
 *
 * @param record - Record of the day, or null when it was never opened.
 * @returns Whether the day is finished.
 */
export function isFinished(record: Readonly<DayRecord> | null): boolean {
  return record !== null && record.results.every((result) => result !== null);
}

/**
 * Tells whether a day has at least one answer.
 *
 * @param record - Record of the day, or null when it was never opened.
 * @returns Whether the day is started.
 */
export function isStarted(record: Readonly<DayRecord> | null): boolean {
  return record !== null && record.results.some((result) => result !== null);
}

function countRun(finished: ReadonlySet<number>, from: number): number {
  let run = 0;
  while (finished.has(from - run)) {
    run += 1;
  }
  return run;
}

function count(results: ReadonlyArray<Result | null>, wanted: Result): number {
  return results.filter((result) => result === wanted).length;
}

/**
 * Summarises the player's finished days the way the original project does.
 *
 * @param player - Player state.
 * @param today - Index of today's day.
 * @returns Streaks, averages, best and worst days and answer tallies.
 */
export function computeStats(player: Readonly<Player>, today: number): Stats {
  const records = Object.entries(player.days)
    .map(([key, record]) => ({ index: Number(key), record }))
    .filter((entry) => isFinished(entry.record))
    .toSorted((first, second) => first.index - second.index);
  const days = records.map(({ index, record }) => ({
    index,
    live: record.live,
    points: pointsOf(record.results),
    size: record.results.length,
  }));
  const finished = new Set(days.map((day) => day.index));
  const total = days.reduce((sum, day) => sum + day.points, 0);
  const recent = days.slice(-RECENT_DAYS);
  let bestDay: DayScore | null = null;
  let worstDay: DayScore | null = null;
  let maxStreak = 0;
  for (const day of days) {
    if (bestDay === null || day.points > bestDay.points) {
      bestDay = day;
    }
    if (worstDay === null || day.points < worstDay.points) {
      worstDay = day;
    }
    maxStreak = Math.max(maxStreak, countRun(finished, day.index));
  }
  const wins = records.reduce((sum, { record }) => sum + count(record.results, "win"), 0);
  const halves = records.reduce((sum, { record }) => sum + count(record.results, "half"), 0);
  const answers = days.reduce((sum, day) => sum + day.size, 0);
  const onDate = days.filter((day) => day.live).length;
  return {
    answers,
    average: days.length === 0 ? 0 : total / days.length,
    average7:
      recent.length === 0 ? 0 : recent.reduce((sum, day) => sum + day.points, 0) / recent.length,
    best: bestDay === null ? 0 : bestDay.points,
    bestDay,
    days,
    finished: days.length,
    halves,
    later: days.length - onDate,
    maxStreak,
    misses: answers - wins - halves,
    onDate,
    perfect: days.filter((day) => day.points === day.size).length,
    streak: countRun(finished, finished.has(today) ? today : today - 1),
    wins,
    worstDay,
  };
}

export type Scenario = "newcomer" | "third-day" | "third-day-finished" | "signed-in";

const DEMO_RESULTS: ReadonlyArray<Result> = [
  "win",
  "lose",
  "win",
  "win",
  "skip",
  "half",
  "win",
  "win",
  "lose",
  "win",
];
const SIX_POINTS: ReadonlyArray<Result> = [
  "win",
  "win",
  "lose",
  "win",
  "skip",
  "win",
  "lose",
  "win",
  "win",
  "lose",
];
const SEVEN_HALF: ReadonlyArray<Result> = [
  "win",
  "win",
  "win",
  "half",
  "win",
  "lose",
  "win",
  "win",
  "skip",
  "win",
];
const PERFECT: ReadonlyArray<Result> = Array.from({ length: PUZZLES_PER_DAY }, () => "win");
const LONG_HISTORY_DAYS = 30;
const MISSED_DAY = 9;
const PERFECT_DAY = 4;
const ARCHIVE_EVERY = 6;
const PATTERNS = [DEMO_RESULTS, SIX_POINTS, SEVEN_HALF];

function demoRecord(results: ReadonlyArray<Result>, live: boolean): DayRecord {
  return { guesses: results.map(() => ""), live, results: [...results] };
}

function shifted(results: ReadonlyArray<Result>, by: number): Array<Result> {
  return results.map((_, index) => results[(index + by) % results.length] ?? "skip");
}

function longHistory(today: number, now: number): Pick<Player, "days" | "playedDates"> {
  const days: Player["days"] = {};
  const playedDates: Array<string> = [];
  for (let back = LONG_HISTORY_DAYS; back >= 1; back -= 1) {
    const index = today - back;
    if (back !== MISSED_DAY && index >= 0) {
      const pattern =
        back === PERFECT_DAY
          ? PERFECT
          : shifted(PATTERNS[back % PATTERNS.length] ?? DEMO_RESULTS, back);
      days[String(index)] = demoRecord(pattern, back % ARCHIVE_EVERY !== 0);
      playedDates.push(dateKey(now - back * MS_PER_DAY));
    }
  }
  return { days, playedDates };
}

/**
 * Builds a ready-made player state for reviewing the onboarding rules and the pages with history.
 *
 * @param scenario - Which situation to show.
 * @param today - Index of today's day.
 * @param now - Current time in ms since epoch.
 * @returns Player state for that situation.
 */
export function scenarioPlayer(scenario: Scenario, today: number, now: number): Player {
  const base = newPlayer();
  if (scenario === "newcomer") {
    return base;
  }
  if (scenario === "signed-in") {
    return {
      ...base,
      ...longHistory(today, now),
      rulesSeen: true,
      user: { email: "tanya@example.com", name: "Таня" },
    };
  }
  const returning: Player = {
    ...base,
    days: {
      [String(today - 2)]: demoRecord(SIX_POINTS, true),
      [String(today - 1)]: demoRecord(SEVEN_HALF, true),
    },
    playedDates: [dateKey(now - 2 * MS_PER_DAY), dateKey(now - MS_PER_DAY)],
    rulesSeen: true,
  };
  if (scenario === "third-day-finished") {
    return {
      ...returning,
      days: { ...returning.days, [String(today)]: demoRecord(DEMO_RESULTS, true) },
      playedDates: [...returning.playedDates, dateKey(now)],
    };
  }
  return returning;
}
