import { catchCells } from "./community";
import { formatPoints, pointsOf } from "./player";
import type { DayRecord, Result } from "./player";

const ROW = 5;
/** Address of the game, so that a shared result leads new players to it. */
export const GAME_LINK = "https://imangulov.uk/ru-catfishing";
const JOY_ABOVE = 8;
const JOY = "🎉";

/** Who won a day of Которыб: the cat (the player), the fish, or nobody. */
export type DayWinner = "cat" | "fish" | "draw";

const WINNER_LINES: Record<DayWinner, string> = {
  cat: "Сегодня победил кот",
  draw: "Сегодня ничья: кот и рыб разошлись миром",
  fish: "Сегодня победил рыб",
};

/**
 * Names the winner of a day: the cat when the player took more than half of the points,
 * the fish when less, a draw at exactly half.
 *
 * @param results - Outcome of each article.
 * @returns The winner.
 */
export function dayWinner(results: ReadonlyArray<Result | null>): DayWinner {
  const points = pointsOf(results) * 2;
  if (points === results.length) {
    return "draw";
  }
  return points > results.length ? "cat" : "fish";
}

/**
 * Says who won a day, in words.
 *
 * @param results - Outcome of each article.
 * @returns The line for the end of the day and for sharing.
 */
export function winnerLine(results: ReadonlyArray<Result | null>): string {
  return WINNER_LINES[dayWinner(results)];
}

/**
 * Builds the text a player shares after a day: the link to the game instead of its name, the score
 * (with a sign of joy above eight points) and the catch in rows of five. No comment on the result.
 *
 * @param dayIndex - Day index.
 * @param record - The finished day.
 * @returns Text to copy.
 */
export function shareText(dayIndex: number, record: Readonly<DayRecord>): string {
  const cells = catchCells(record.results);
  const rows: Array<string> = [];
  for (let start = 0; start < cells.length; start += ROW) {
    rows.push(cells.slice(start, start + ROW).join(""));
  }
  const points = pointsOf(record.results);
  const score = `${formatPoints(points)}/${String(record.results.length)}`;
  const joy = points > JOY_ABOVE ? ` ${JOY}` : "";
  return [`${GAME_LINK} · день ${String(dayIndex)} · ${score}${joy}`, ...rows].join("\n");
}
