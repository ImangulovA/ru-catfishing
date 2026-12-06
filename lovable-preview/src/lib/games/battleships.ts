import { z } from "zod";

import { cellKey } from "./train-tracks";
import type { LineCounts } from "./train-tracks";

/** One day of Battleships, as in the original project. */
export const fleetDaySchema = z.object({
  colClues: z.array(z.number()),
  cols: z.number(),
  fleet: z.array(z.number()),
  givens: z.array(z.tuple([z.number(), z.number(), z.string()])),
  rowClues: z.array(z.number()),
  rows: z.number(),
  solution: z.array(z.tuple([z.number(), z.number()])),
  tier: z.string(),
});
export type FleetDay = z.infer<typeof fleetDaySchema>;

/** What the player marked: ship cells and water cells. */
export const fleetStateSchema = z.object({
  done: z.boolean(),
  ship: z.array(z.string()),
  water: z.array(z.string()),
});
export type FleetState = z.infer<typeof fleetStateSchema>;

/** What a cell shows. */
export type CellKind = "ship" | "water" | "empty";

/** The board as the player sees it, with everything derived from the marks. */
export interface FleetView {
  /** Kind of every cell, by key. */
  kinds: Map<string, CellKind>;
  /** Cells the puzzle gave away; they cannot be changed. */
  locked: Set<string>;
  /** Ship cells per row and column. */
  counts: LineCounts;
  /** Lengths of the ships that are fully boxed in by water or the border. */
  found: Array<number>;
}

const ORTHOGONAL: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const DIAGONAL: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function cells(day: Readonly<FleetDay>): Array<readonly [number, number]> {
  return Array.from({ length: day.rows * day.cols }, (_, index) => [
    Math.floor(index / day.cols),
    index % day.cols,
  ]);
}

function neighbours(
  day: Readonly<FleetDay>,
  row: number,
  col: number,
): Array<readonly [number, number]> {
  return ORTHOGONAL.flatMap(([dr, dc]): Array<readonly [number, number]> => {
    const nextRow = row + dr;
    const nextCol = col + dc;
    return nextRow >= 0 && nextCol >= 0 && nextRow < day.rows && nextCol < day.cols
      ? [[nextRow, nextCol]]
      : [];
  });
}

interface Ship {
  /** Number of cells. */
  size: number;
  /** Whether every cell around it is water or the border. */
  boxed: boolean;
}

function shipFrom(
  day: Readonly<FleetDay>,
  ships: ReadonlySet<string>,
  isOpen: (key: string) => boolean,
  seen: Set<string>,
  start: readonly [number, number],
): Ship {
  const stack = [start];
  let size = 0;
  let boxed = true;
  for (let cell = stack.pop(); cell !== undefined; cell = stack.pop()) {
    size += 1;
    for (const next of neighbours(day, cell[0], cell[1])) {
      const key = cellKey(next[0], next[1]);
      if (ships.has(key) && !seen.has(key)) {
        seen.add(key);
        stack.push(next);
      } else if (!ships.has(key) && isOpen(key)) {
        boxed = false;
      }
    }
  }
  return { boxed, size };
}

function components(
  day: Readonly<FleetDay>,
  ships: ReadonlySet<string>,
  isOpen: (key: string) => boolean,
): Array<Ship> {
  const seen = new Set<string>();
  const found: Array<Ship> = [];
  for (const cell of cells(day)) {
    const start = cellKey(cell[0], cell[1]);
    if (ships.has(start) && !seen.has(start)) {
      seen.add(start);
      found.push(shipFrom(day, ships, isOpen, seen, cell));
    }
  }
  return found;
}

function shipCells(kinds: ReadonlyMap<string, CellKind>): Set<string> {
  return new Set([...kinds].flatMap(([key, kind]) => (kind === "ship" ? [key] : [])));
}

/**
 * Works out what the board shows: given cells, the player's marks, and water filled in automatically
 * in every row and column that already has all its ship cells.
 *
 * @param day - The day.
 * @param state - The player's marks.
 * @returns The board.
 */
export function fleetView(day: Readonly<FleetDay>, state: Readonly<FleetState>): FleetView {
  const kinds = new Map<string, CellKind>();
  const locked = new Set<string>();
  for (const key of state.water) {
    kinds.set(key, "water");
  }
  for (const key of state.ship) {
    kinds.set(key, "ship");
  }
  for (const [row, col, kind] of day.givens) {
    const key = cellKey(row, col);
    locked.add(key);
    kinds.set(key, kind === "water" ? "water" : "ship");
  }
  const rows = Array.from({ length: day.rows }, () => 0);
  const cols = Array.from({ length: day.cols }, () => 0);
  for (const [row, col] of cells(day)) {
    if (kinds.get(cellKey(row, col)) === "ship") {
      rows[row] = (rows[row] ?? 0) + 1;
      cols[col] = (cols[col] ?? 0) + 1;
    }
  }
  for (const [row, col] of cells(day)) {
    const key = cellKey(row, col);
    const full = rows[row] === day.rowClues[row] || cols[col] === day.colClues[col];
    if (full && !kinds.has(key)) {
      kinds.set(key, "water");
    }
  }
  const ships = shipCells(kinds);
  const found = components(day, ships, (key) => !kinds.has(key)).flatMap((ship) =>
    ship.boxed ? [ship.size] : [],
  );
  return { counts: { cols, rows }, found, kinds, locked };
}

/**
 * Tells whether the marked ships are a correct fleet: the counts match, no two ships touch even at a corner,
 * and the ship lengths are exactly the fleet.
 *
 * @param day - The day.
 * @param view - The board.
 * @returns True when solved.
 */
export function isFleetSolved(day: Readonly<FleetDay>, view: Readonly<FleetView>): boolean {
  const ships = shipCells(view.kinds);
  const countsMatch =
    view.counts.rows.every((count, row) => count === day.rowClues[row]) &&
    view.counts.cols.every((count, col) => count === day.colClues[col]);
  const touching = cells(day).some(
    ([row, col]) =>
      ships.has(cellKey(row, col)) &&
      DIAGONAL.some(([dr, dc]) => ships.has(cellKey(row + dr, col + dc))),
  );
  const have = components(day, ships, () => false)
    .map((ship) => ship.size)
    .toSorted((a, b) => a - b);
  const want = day.fleet.toSorted((a, b) => a - b);
  return (
    countsMatch &&
    !touching &&
    have.length === want.length &&
    have.every((size, index) => size === want[index])
  );
}

/**
 * Changes a cell to the next mark: ship, then water, then empty. Given cells stay.
 *
 * @param state - The player's marks.
 * @param day - The day.
 * @param key - Cell key.
 * @returns New state.
 */
export function cycleCell(
  state: Readonly<FleetState>,
  day: Readonly<FleetDay>,
  key: string,
): FleetState {
  if (fleetView(day, state).locked.has(key)) {
    return state;
  }
  const ship = state.ship.filter((cell) => cell !== key);
  const water = state.water.filter((cell) => cell !== key);
  let next: FleetState = { done: false, ship: [...ship, key], water };
  if (state.ship.includes(key)) {
    next = { done: false, ship, water: [...water, key] };
  } else if (state.water.includes(key)) {
    next = { done: false, ship, water };
  }
  return { ...next, done: isFleetSolved(day, fleetView(day, next)) };
}

/**
 * Pairs every ship of the fleet with whether the player has boxed in a ship of that length.
 *
 * @param day - The day.
 * @param found - Lengths of the boxed-in ships.
 * @returns The fleet, longest first.
 */
export function fleetTray(
  day: Readonly<FleetDay>,
  found: ReadonlyArray<number>,
): Array<{ size: number; done: boolean }> {
  const pool = [...found];
  return day.fleet
    .toSorted((a, b) => b - a)
    .map((size) => {
      const index = pool.indexOf(size);
      if (index !== -1) {
        pool.splice(index, 1);
      }
      return { done: index !== -1, size };
    });
}
