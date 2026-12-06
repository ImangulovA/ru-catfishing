import { z } from "zod";

const clueSchema = z.object({
  alt_answers: z.array(z.string()).optional(),
  answer: z.string(),
  cells: z.array(z.number().int().positive()),
  clue: z.string(),
  display: z.string().optional(),
});

/** One day of the Acrostic as shipped in `public/games/acrosstikh/`. */
export const acrosticDaySchema = z.object({
  clues: z.array(clueSchema),
  fact: z.string(),
  key: z.string(),
  key_note: z.string().nullish(),
  source: z.object({ title: z.string(), url: z.string() }).nullish(),
});
export type AcrosticDay = z.infer<typeof acrosticDaySchema>;

/** Saved state of a day. */
export const acrosticStateSchema = z.object({
  gaveUp: z.boolean(),
  guesses: z.number().int(),
  known: z.array(z.number().int()),
  misses: z.number().int(),
});
export type AcrosticState = z.infer<typeof acrosticStateSchema>;

/** One piece of the fact: a numbered letter cell or a fixed punctuation mark. */
export type FactToken =
  { kind: "cell"; cell: number; letter: string } | { kind: "glyph"; glyph: string };

/** Outcome of one guess. */
export interface GuessResult {
  /** State after the guess. */
  state: AcrosticState;
  /** What the guess did. */
  verdict: AcrosticVerdict;
}

/** What a guess did. */
export type AcrosticVerdict = "answer" | "word" | "key" | "already" | "miss" | "wait";

interface Target {
  kind: "answer" | "word" | "key";
  text: string;
  cells: ReadonlyArray<number>;
}

const OTHER = /[^А-Я]/gu;
const SPACE = /\s/u;

/**
 * Folds text to the puzzle alphabet: upper case, Ё as Е, letters only.
 *
 * @param text - Anything the player typed or the puzzle holds.
 * @returns Puzzle letters only.
 */
export function normalize(text: string): string {
  return text.toUpperCase().replaceAll("Ё", "Е").replaceAll(OTHER, "");
}

/**
 * Splits the fact into words of numbered cells; cell numbers start at 1.
 *
 * @param fact - The hidden sentence.
 * @returns Words, each a list of cells and punctuation marks.
 */
export function parseFact(fact: string): Array<Array<FactToken>> {
  const words: Array<Array<FactToken>> = [];
  let current: Array<FactToken> = [];
  let cell = 0;
  for (const char of fact) {
    const letter = normalize(char);
    if (letter !== "") {
      cell += 1;
      current.push({ cell, kind: "cell", letter });
    } else if (SPACE.test(char)) {
      if (current.length > 0) {
        words.push(current);
        current = [];
      }
    } else {
      current.push({ glyph: char, kind: "glyph" });
    }
  }
  if (current.length > 0) {
    words.push(current);
  }
  return words;
}

function cellsOf(word: ReadonlyArray<FactToken>): Array<number> {
  return word.flatMap((token) => (token.kind === "cell" ? [token.cell] : []));
}

function targetsOf(day: AcrosticDay): Array<Target> {
  const answers = day.clues.flatMap((clue) =>
    [clue.answer, ...(clue.alt_answers ?? [])].map((text): Target => ({
      cells: clue.cells,
      kind: "answer",
      text: normalize(text),
    })),
  );
  const words = parseFact(day.fact)
    .map((word): Target => {
      const cells = cellsOf(word);
      return {
        cells,
        kind: "word",
        text: word.map((token) => (token.kind === "cell" ? token.letter : "")).join(""),
      };
    })
    .filter((target) => target.text.length > 1);
  const key: Target = {
    cells: day.clues.flatMap((clue) => clue.cells.slice(0, 1)),
    kind: "key",
    text: normalize(day.key),
  };
  return [...answers, ...words, key];
}

/**
 * Starts a day with nothing opened.
 *
 * @returns Empty state.
 */
export function newAcrosticState(): AcrosticState {
  return { gaveUp: false, guesses: 0, known: [], misses: 0 };
}

/**
 * Tells whether every letter of the fact is open.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @returns True when the day is over.
 */
export function isComplete(day: AcrosticDay, state: AcrosticState): boolean {
  return (
    state.gaveUp ||
    day.clues.every((clue) => clue.cells.every((cell) => state.known.includes(cell)))
  );
}

/**
 * Checks one guess against every clue answer, every word of the fact and the key phrase.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param text - What the player typed.
 * @param final - True when the player pressed Enter; only then a wrong guess counts as a miss.
 * @returns New state and what happened.
 */
export function guess(
  day: AcrosticDay,
  state: AcrosticState,
  text: string,
  final: boolean,
): GuessResult {
  const typed = normalize(text);
  const targets = targetsOf(day);
  const hits = targets.filter((target) => target.text === typed);
  const first = hits[0];
  if (typed === "" || first === undefined) {
    return final && typed !== ""
      ? { state: { ...state, misses: state.misses + 1 }, verdict: "miss" }
      : { state, verdict: "wait" };
  }
  const isOpen = (target: Target): boolean =>
    target.cells.every((cell) => state.known.includes(cell));
  const longer = targets.some(
    (target) =>
      target.text.length > typed.length && target.text.startsWith(typed) && !isOpen(target),
  );
  if (!final && longer) {
    return { state, verdict: "wait" };
  }
  const fresh = hits.filter((target) => !isOpen(target));
  const opened = fresh[0];
  if (opened === undefined) {
    return { state, verdict: "already" };
  }
  const known = [...new Set([...state.known, ...fresh.flatMap((target) => target.cells)])].toSorted(
    (left, right) => left - right,
  );
  return { state: { ...state, guesses: state.guesses + 1, known }, verdict: opened.kind };
}

/**
 * Opens everything and marks the day as given up.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @returns Finished state.
 */
export function giveUp(day: AcrosticDay, state: AcrosticState): AcrosticState {
  const known = day.clues.flatMap((clue) => clue.cells).toSorted((left, right) => left - right);
  return { ...state, gaveUp: true, known };
}
