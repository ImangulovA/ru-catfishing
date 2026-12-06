/** A task where the player picks one option; `correct` is null when every option teaches something. */
export interface ChoiceTask {
  kind: "choice";
  /** Options to pick from. */
  options: ReadonlyArray<string>;
  /** Index of the right option, or null when any option is fine. */
  correct: number | null;
  /** What the mascot says to each option, when it differs by option. */
  replies?: ReadonlyArray<string>;
}

/** A task where the player types a short answer. */
export interface TypeTask {
  kind: "type";
  /** Label of the field. */
  label: string;
  /** Accepted answers, in any case. */
  answers: ReadonlyArray<string>;
}

/** A task on a small board: the player marks the right cells. */
export interface CellsTask {
  kind: "cells";
  /** Number of rows. */
  rows: number;
  /** Number of columns. */
  cols: number;
  /** Indexes of the cells to mark, row by row. */
  target: ReadonlyArray<number>;
  /** Cells that are marked from the start and cannot be changed. */
  fixed: ReadonlyArray<number>;
  /** Whether marked cells are drawn as railway pieces joined to their marked neighbours. */
  rails?: true;
}

/**
 * Finds the sides through which a marked cell joins its marked neighbours.
 *
 * @param task - The board.
 * @param on - Marked cells.
 * @param cell - The cell.
 * @returns Sides, among N, S, E and W.
 */
export function railSides(
  task: Readonly<CellsTask>,
  on: ReadonlyArray<number>,
  cell: number,
): Array<"N" | "S" | "E" | "W"> {
  const col = cell % task.cols;
  const sides: Array<"N" | "S" | "E" | "W"> = [];
  if (on.includes(cell - task.cols)) {
    sides.push("N");
  }
  if (on.includes(cell + task.cols)) {
    sides.push("S");
  }
  if (col > 0 && on.includes(cell - 1)) {
    sides.push("W");
  }
  if (col < task.cols - 1 && on.includes(cell + 1)) {
    sides.push("E");
  }
  return sides;
}

/** A task where the player builds a word from letter tiles. */
export interface TilesTask {
  kind: "tiles";
  /** Letters of the bank. */
  letters: ReadonlyArray<string>;
  /** The word to build. */
  answer: string;
}

/** One small thing the player does in a lesson. */
export type Task = ChoiceTask | TypeTask | CellsTask | TilesTask;

/** What the player did in a task. */
export type TaskInput =
  | { kind: "choice"; picked: number }
  | { kind: "type"; text: string }
  | { kind: "cells"; on: ReadonlyArray<number> }
  | { kind: "tiles"; word: string };

/** One step of a lesson. */
export interface Step {
  /** What the mascot says before the task. */
  say: string;
  /** The question above the task. */
  prompt: string;
  /** Lines shown as given facts, such as the categories of an article. */
  show?: ReadonlyArray<string>;
  /** The task. */
  task: Task;
  /** What the mascot says to a right answer. */
  good: string;
  /** What the mascot says to a wrong answer: a hint, never a scolding. */
  bad: string;
}

/** The interactive «Как играть» of one game. */
export interface Lesson {
  /** Steps, in order. */
  steps: ReadonlyArray<Step>;
}

/** Wrong tries after which the lesson shows the answer itself. */
export const MISSES_BEFORE_ANSWER = 2;

/**
 * Makes typed text comparable: case, «ё» and extra spaces do not matter.
 *
 * @param text - Typed text.
 * @returns Comparable text.
 */
export function plain(text: string): string {
  return text.trim().toLowerCase().replaceAll("ё", "е").replaceAll(/\s+/gu, " ");
}

function sameCells(a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean {
  const left = [...new Set(a)].toSorted((x, y) => x - y);
  const right = [...new Set(b)].toSorted((x, y) => x - y);
  return left.length === right.length && left.every((cell, index) => cell === right[index]);
}

/**
 * Tells whether the player did the task right.
 *
 * @param task - The task.
 * @param input - What the player did.
 * @returns True when the answer is right.
 */
export function checkTask(task: Readonly<Task>, input: Readonly<TaskInput>): boolean {
  if (task.kind === "choice" && input.kind === "choice") {
    const inRange = input.picked >= 0 && input.picked < task.options.length;
    return inRange && (task.correct === null || task.correct === input.picked);
  }
  if (task.kind === "type" && input.kind === "type") {
    const typed = plain(input.text);
    return typed !== "" && task.answers.some((answer) => plain(answer) === typed);
  }
  if (task.kind === "cells" && input.kind === "cells") {
    return sameCells(task.target, input.on);
  }
  if (task.kind === "tiles" && input.kind === "tiles") {
    return plain(task.answer) === plain(input.word);
  }
  return false;
}

/**
 * Says the right answer of a task in words, for the moment the lesson gives it away.
 *
 * @param task - The task.
 * @returns The answer, or an empty string when the board shows it instead.
 */
export function answerText(task: Readonly<Task>): string {
  if (task.kind === "choice") {
    return task.correct === null ? "" : (task.options[task.correct] ?? "");
  }
  if (task.kind === "type") {
    return task.answers[0] ?? "";
  }
  return task.kind === "tiles" ? task.answer : "";
}

/** The numbers on the edges of a board task. */
export interface CellClues {
  /** Marked cells in every column. */
  cols: ReadonlyArray<number>;
  /** Marked cells in every row. */
  rows: ReadonlyArray<number>;
}

/**
 * Counts the marked cells in every row and column of a board task: the numbers on its edges.
 *
 * @param task - The board task.
 * @returns Counts by column and by row.
 */
export function cellClues(task: Readonly<CellsTask>): CellClues {
  const cols = Array.from(
    { length: task.cols },
    (_, col) => task.target.filter((cell) => cell % task.cols === col).length,
  );
  const rows = Array.from(
    { length: task.rows },
    (_, row) => task.target.filter((cell) => Math.floor(cell / task.cols) === row).length,
  );
  return { cols, rows };
}
