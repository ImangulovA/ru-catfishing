import { PUZZLES_PER_DAY } from "./day";
import { pointsOf } from "./player";
import type { Result } from "./player";

/*
 * Demo data only: the original project reads other players' results from its server. This visualisation has no
 * server, so the table of the day and the shares of players are generated from the day number, the same every time.
 */

const NAMES = [
  "Маша К.",
  "Тимур",
  "Оля",
  "Гоша",
  "Вера П.",
  "Лев",
  "Соня",
  "Игорь Н.",
  "Даша",
  "Рустам",
  "Аня",
  "Костя",
  "Женя",
  "Катя М.",
  "Миша",
  "Нина",
];
const FRIENDS = 3;
const MULTIPLIER = 9301;
const INCREMENT = 49_297;
const MODULUS = 233_280;
const MIN_PLAYERS = 26;
const PLAYERS_SPREAD = 20;
const WIN_CHANCE = 0.56;
const HALF_CHANCE = 0.08;
const MIN_EASE = 0.75;
const EASE_SPREAD = 0.45;
const ANON_EVERY = 3;
const TAG_BASE = 16;
const TAG_SPAN = 65_536;
const TAG_LENGTH = 4;
const SEED_STEP = 7919;
const PERCENT = 100;
const EMOJI: Record<Result, string> = { half: "😼", lose: "🐠", skip: "🐠", win: "🐱" };

/** One line of the table of the day. */
export interface TableRow {
  /** Stable key. */
  id: string;
  /** Place; equal points share a place. */
  place: number;
  /** Shown name. */
  name: string;
  /** Whether the player is not signed in. */
  anonymous: boolean;
  /** Whether the player is a friend of the signed-in player. */
  friend: boolean;
  /** Whether this is the current player. */
  me: boolean;
  /** Whether the day was played from the archive. */
  archive: boolean;
  /** Points. */
  points: number;
  /** The catch: one emoji per article. */
  catch: string;
  /** Outcome of each article. */
  results: ReadonlyArray<Result | null>;
}

function generator(seed: number): () => number {
  let state = Math.abs(seed) % MODULUS;
  return (): number => {
    state = (state * MULTIPLIER + INCREMENT) % MODULUS;
    return state / MODULUS;
  };
}

function randomResults(random: () => number, ease: number): Array<Result> {
  return Array.from({ length: PUZZLES_PER_DAY }, () => {
    const roll = random();
    if (roll < WIN_CHANCE * ease) {
      return "win";
    }
    return roll < WIN_CHANCE * ease + HALF_CHANCE ? "half" : "lose";
  });
}

/**
 * Draws the catch of a day as emoji.
 *
 * @param results - Outcome of each article.
 * @returns One emoji per article.
 */
export function catchRow(results: ReadonlyArray<Result | null>): string {
  return catchCells(results).join("");
}

/**
 * Draws the catch of a day as separate emoji.
 *
 * @param results - Outcome of each article.
 * @returns One emoji per article.
 */
export function catchCells(results: ReadonlyArray<Result | null>): Array<string> {
  return results.map((result) => EMOJI[result ?? "skip"]);
}

/** The current player's line to add to the table. */
export interface OwnResult {
  /** Shown name. */
  name: string;
  /** Whether the player is not signed in. */
  anonymous: boolean;
  /** Whether the day was played from the archive. */
  archive: boolean;
  /** Outcome of each article. */
  results: ReadonlyArray<Result | null>;
}

/**
 * Builds the demo table of a day, best first, with the current player in it once they finished the day.
 *
 * @param day - Day index.
 * @param own - The current player's result, or null when they have not finished the day.
 * @returns Lines of the table.
 */
export function dayTable(day: number, own: Readonly<OwnResult> | null): Array<TableRow> {
  const random = generator((day + 1) * SEED_STEP);
  const players = MIN_PLAYERS + Math.floor(random() * PLAYERS_SPREAD);
  const ease = MIN_EASE + random() * EASE_SPREAD;
  const rows: Array<TableRow> = [];
  for (let index = 0; index < players; index += 1) {
    const results = randomResults(random, ease);
    const anonymous = index % ANON_EVERY === 2;
    const tag = Math.floor(random() * TAG_SPAN)
      .toString(TAG_BASE)
      .padStart(TAG_LENGTH, "0");
    const known = NAMES[index % NAMES.length] ?? "Игрок";
    rows.push({
      anonymous,
      archive: random() < HALF_CHANCE,
      catch: catchRow(results),
      friend: !anonymous && index % NAMES.length < FRIENDS,
      id: `p${String(index)}`,
      me: false,
      name: anonymous ? `Аноним ··${tag}` : known,
      place: 0,
      points: pointsOf(results),
      results,
    });
  }
  if (own !== null) {
    rows.push({
      anonymous: own.anonymous,
      archive: own.archive,
      catch: catchRow(own.results),
      friend: true,
      id: "me",
      me: true,
      name: own.name,
      place: 0,
      points: pointsOf(own.results),
      results: own.results,
    });
  }
  const sorted = rows.toSorted((first, second) => second.points - first.points);
  for (const row of sorted) {
    row.place = 1 + sorted.filter((other) => other.points > row.points).length;
  }
  return sorted;
}

/** How the other players did on one article. */
export interface ArticleShare {
  /** Percent who guessed it. */
  win: number;
  /** Percent who claimed ½ point. */
  half: number;
  /** Players who answered. */
  players: number;
}

/**
 * Tells how the players of the demo table did on each article of a day.
 *
 * @param day - Day index.
 * @returns One share per article.
 */
export function articleShares(day: number): Array<ArticleShare> {
  const rows = dayTable(day, null);
  return Array.from({ length: PUZZLES_PER_DAY }, (_, index) => {
    const cells = rows.map((row) => row.results[index] ?? "lose");
    return {
      half: Math.round((cells.filter((cell) => cell === "half").length / rows.length) * PERCENT),
      players: rows.length,
      win: Math.round((cells.filter((cell) => cell === "win").length / rows.length) * PERCENT),
    };
  });
}

/**
 * Averages the points of the demo table of a day.
 *
 * @param day - Day index.
 * @returns Average points of all players.
 */
export function dayAverage(day: number): number {
  const rows = dayTable(day, null);
  return rows.reduce((sum, row) => sum + row.points, 0) / rows.length;
}

/**
 * Tells what share of the demo table scored more than the player on a day.
 *
 * @param day - Day index.
 * @param points - The player's points.
 * @returns Share from 0 to 1.
 */
export function shareAbove(day: number, points: number): number {
  const rows = dayTable(day, null);
  return rows.filter((row) => row.points > points).length / rows.length;
}
