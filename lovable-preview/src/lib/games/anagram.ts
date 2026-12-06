import { z } from "zod";

/** Points every day starts with. */
export const MAX_SCORE = 20;
const COST_CHECK = 0.5;
const COST_SOURCE_LETTER = 1;
const COST_SOURCE_WORD_CAP = 4;
const COST_FINAL_LETTER = 1.5;
const COST_WRONG_FINAL = 1;
const COST_FINAL_CLUE = 4;
const TENTHS = 10;

const wordSchema = z.object({ clue: z.string(), word: z.string() });

/** One day of the anagram game. */
export const anagramDaySchema = z.object({
  a: wordSchema,
  accept: z.array(z.string()).optional(),
  b: wordSchema,
  c: wordSchema,
  difficulty: z.number(),
});
export type AnagramDay = z.infer<typeof anagramDaySchema>;

const sourceSchema = z.object({
  checkedOk: z.boolean(),
  fullReveal: z.boolean(),
  revealed: z.array(z.number()),
  spent: z.number(),
  typed: z.array(z.string()),
});

/** Everything the player did on a day of the anagram game. */
export const anagramStateSchema = z.object({
  a: sourceSchema,
  b: sourceSchema,
  checks: z.number(),
  clueRevealed: z.boolean(),
  final: z.array(z.string()),
  finished: z.boolean(),
  pool: z.array(z.string()),
  revealedFinal: z.array(z.number()),
  score: z.number(),
  won: z.boolean(),
  wrongGuesses: z.number(),
});
export type AnagramState = z.infer<typeof anagramStateSchema>;
type Source = z.infer<typeof sourceSchema>;

/** Which source word an action is about. */
export type Which = "a" | "b";

function round1(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}

function charge(score: number, amount: number): number {
  return Math.max(0, round1(score - amount));
}

function blank(word: string): Array<string> {
  return Array.from(word, () => "");
}

function emptySource(word: string): Source {
  return { checkedOk: false, fullReveal: false, revealed: [], spent: 0, typed: blank(word) };
}

/**
 * Creates the state of a day nobody has touched yet.
 *
 * @param day - The day.
 * @returns Fresh state with the full score.
 */
export function newAnagramState(day: Readonly<AnagramDay>): AnagramState {
  return {
    a: emptySource(day.a.word),
    b: emptySource(day.b.word),
    checks: 0,
    clueRevealed: false,
    final: blank(day.c.word),
    finished: false,
    pool: [],
    revealedFinal: [],
    score: MAX_SCORE,
    won: false,
    wrongGuesses: 0,
  };
}

/**
 * Keeps the letter pool in step with what is typed in the two source words, preserving the order of letters kept.
 *
 * @param pool - Current pool.
 * @param typed - Letters typed in both source words.
 * @returns New pool.
 */
export function reconcilePool(
  pool: ReadonlyArray<string>,
  typed: ReadonlyArray<string>,
): Array<string> {
  const need = new Map<string, number>();
  for (const letter of typed) {
    if (letter !== "") {
      need.set(letter, (need.get(letter) ?? 0) + 1);
    }
  }
  const kept: Array<string> = [];
  for (const letter of pool) {
    const left = need.get(letter) ?? 0;
    if (left > 0) {
      kept.push(letter);
      need.set(letter, left - 1);
    }
  }
  for (const [letter, left] of need) {
    for (let copy = 0; copy < left; copy += 1) {
      kept.push(letter);
    }
  }
  return kept;
}

function withPool(state: Readonly<AnagramState>): AnagramState {
  return { ...state, pool: reconcilePool(state.pool, [...state.a.typed, ...state.b.typed]) };
}

/**
 * Types (or clears) one letter of a source word.
 *
 * @param state - Current state.
 * @param which - Source word.
 * @param index - Letter position.
 * @param letter - Upper-case letter, or empty to clear.
 * @returns New state.
 */
export function typeSource(
  state: Readonly<AnagramState>,
  which: Which,
  index: number,
  letter: string,
): AnagramState {
  const source = state[which];
  return withPool({
    ...state,
    [which]: { ...source, checkedOk: false, typed: source.typed.with(index, letter) },
  });
}

/**
 * Checks a source word; costs half a point whatever the outcome.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param which - Source word.
 * @returns New state; `checkedOk` of the word says whether it was right.
 */
export function checkSource(
  state: Readonly<AnagramState>,
  day: Readonly<AnagramDay>,
  which: Which,
): AnagramState {
  const source = state[which];
  const right = source.typed.join("") === day[which].word.toUpperCase();
  return {
    ...state,
    checks: state.checks + 1,
    score: charge(state.score, COST_CHECK),
    [which]: { ...source, checkedOk: right },
  };
}

/**
 * Opens the next letter of a source word: one point each, at most four points per word.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param which - Source word.
 * @returns New state.
 */
export function revealSourceLetter(
  state: Readonly<AnagramState>,
  day: Readonly<AnagramDay>,
  which: Which,
): AnagramState {
  const source = state[which];
  const word = day[which].word.toUpperCase();
  const index = Array.from(word).findIndex((_, position) => !source.revealed.includes(position));
  if (source.fullReveal || index === -1) {
    return state;
  }
  const pay = Math.min(COST_SOURCE_LETTER, Math.max(0, COST_SOURCE_WORD_CAP - source.spent));
  const revealed = [...source.revealed, index];
  return withPool({
    ...state,
    score: charge(state.score, pay),
    [which]: {
      ...source,
      fullReveal: revealed.length === word.length,
      revealed,
      spent: round1(source.spent + pay),
      typed: source.typed.with(index, word.charAt(index)),
    },
  });
}

/**
 * Opens a whole source word: whatever is left of its four points.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param which - Source word.
 * @returns New state.
 */
export function revealSourceWord(
  state: Readonly<AnagramState>,
  day: Readonly<AnagramDay>,
  which: Which,
): AnagramState {
  const source = state[which];
  if (source.fullReveal) {
    return state;
  }
  const word = day[which].word.toUpperCase();
  return withPool({
    ...state,
    score: charge(state.score, Math.max(0, COST_SOURCE_WORD_CAP - source.spent)),
    [which]: {
      ...source,
      fullReveal: true,
      revealed: Array.from(word, (_, position) => position),
      spent: COST_SOURCE_WORD_CAP,
      typed: Array.from(word),
    },
  });
}

/**
 * Opens the next letter of the final answer for a point and a half.
 *
 * @param state - Current state.
 * @param day - The day.
 * @returns New state.
 */
export function revealFinalLetter(
  state: Readonly<AnagramState>,
  day: Readonly<AnagramDay>,
): AnagramState {
  const word = day.c.word.toUpperCase();
  const index = Array.from(word).findIndex(
    (_, position) => !state.revealedFinal.includes(position),
  );
  if (index === -1) {
    return state;
  }
  return {
    ...state,
    final: state.final.with(index, word.charAt(index)),
    revealedFinal: [...state.revealedFinal, index],
    score: charge(state.score, COST_FINAL_LETTER),
  };
}

/**
 * Opens the clue of the final answer for four points, once.
 *
 * @param state - Current state.
 * @returns New state.
 */
export function revealClue(state: Readonly<AnagramState>): AnagramState {
  return state.clueRevealed
    ? state
    : { ...state, clueRevealed: true, score: charge(state.score, COST_FINAL_CLUE) };
}

/**
 * Submits the final answer: right ends the day, wrong costs a point.
 *
 * @param state - Current state.
 * @param day - The day.
 * @returns New state, or the same state when the answer is not fully typed.
 */
export function submitFinal(
  state: Readonly<AnagramState>,
  day: Readonly<AnagramDay>,
): AnagramState {
  const typed = state.final.join("");
  if (typed.length < day.c.word.length) {
    return state;
  }
  const accepted = day.accept === undefined || day.accept.length === 0 ? [day.c.word] : day.accept;
  if (accepted.some((word) => word.toUpperCase() === typed)) {
    return { ...state, finished: true, won: true };
  }
  return {
    ...state,
    score: charge(state.score, COST_WRONG_FINAL),
    wrongGuesses: state.wrongGuesses + 1,
  };
}

/**
 * Gives up: the day ends with zero points.
 *
 * @param state - Current state.
 * @returns New state.
 */
export function giveUp(state: Readonly<AnagramState>): AnagramState {
  return { ...state, finished: true, score: 0, won: false };
}

/**
 * Sums up the help used, as the emoji row of the share text.
 *
 * @param state - Finished state.
 * @param clean - Text for a day solved without any help.
 * @param lost - Text for a day given up.
 * @returns Emoji row.
 */
export function anagramMarks(state: Readonly<AnagramState>, clean: string, lost: string): string {
  if (!state.won) {
    return lost;
  }
  const sources = [state.a, state.b];
  const words = sources.filter((source) => source.fullReveal).length;
  const letters = sources
    .filter((source) => !source.fullReveal)
    .reduce((sum, source) => sum + source.revealed.length, 0);
  const groups = [
    "🟨".repeat(words),
    "🔤".repeat(letters),
    state.clueRevealed ? "💡" : "",
    "🎯".repeat(state.revealedFinal.length),
    "🔍".repeat(state.checks),
    "❌".repeat(state.wrongGuesses),
  ].filter((group) => group !== "");
  return groups.length === 0 ? clean : groups.join(" ");
}

/**
 * Lists the letters still in the pool: a letter placed in the final answer leaves it.
 *
 * @param pool - All letters of the two source words, in display order.
 * @param final - Boxes of the final answer; empty strings for empty boxes.
 * @returns Pool positions still free, with their letters.
 */
export function poolLeft(
  pool: ReadonlyArray<string>,
  final: ReadonlyArray<string>,
): Array<{ letter: string; index: number }> {
  const used = final.flatMap((letter) => (letter === "" ? [] : [letter.toUpperCase()]));
  const left: Array<{ letter: string; index: number }> = [];
  pool.forEach((letter, index) => {
    const at = used.indexOf(letter.toUpperCase());
    if (at === -1) {
      left.push({ index, letter });
    } else {
      used.splice(at, 1);
    }
  });
  return left;
}
