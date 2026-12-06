import { describe, expect, it } from "vitest";

import { guess, isComplete, newAcrosticState, normalize, parseFact } from "@/lib/games/acrostic";
import type { AcrosticDay } from "@/lib/games/acrostic";

// Fact "Ёж на ели": cells Е1 Ж2 Н3 А4 Е5 Л6 И7.
const DAY: AcrosticDay = {
  clues: [
    { answer: "ЕИЛ", cells: [1, 7, 6], clue: "Первая" },
    { alt_answers: ["Жена"], answer: "ЖНЕА", cells: [2, 3, 5, 4], clue: "Вторая" },
  ],
  fact: "Ёж на ели",
  key: "еж",
};

describe("Акросстих", () => {
  it("ignores case, ё and punctuation", () => {
    expect(normalize("Ёж-на, ели!")).toBe("ЕЖНАЕЛИ");
  });

  it("numbers the letters of the fact from 1 and keeps punctuation in place", () => {
    const words = parseFact("Да, это");
    expect(words).toHaveLength(2);
    expect(words[0]).toEqual([
      { cell: 1, kind: "cell", letter: "Д" },
      { cell: 2, kind: "cell", letter: "А" },
      { glyph: ",", kind: "glyph" },
    ]);
  });

  it("a clue answer opens its cells in the fact", () => {
    const result = guess(DAY, newAcrosticState(), "еил", true);
    expect(result.verdict).toBe("answer");
    expect(result.state.known).toEqual([1, 6, 7]);
  });

  it("an alternative spelling opens the same cells", () => {
    expect(guess(DAY, newAcrosticState(), "жена", true).state.known).toEqual([2, 3, 4, 5]);
  });

  it("the key phrase opens the first letter of every answer", () => {
    const result = guess(DAY, newAcrosticState(), "ёж", true);
    // «ЕЖ» is both the first word of the fact (cells 1, 2) and the key (cells 1, 2).
    expect(result.state.known).toEqual([1, 2]);
  });

  it("a wrong guess costs a miss only on Enter", () => {
    expect(guess(DAY, newAcrosticState(), "кот", false).state.misses).toBe(0);
    expect(guess(DAY, newAcrosticState(), "кот", true).state.misses).toBe(1);
  });

  it("an opened target is reported, not counted again", () => {
    const once = guess(DAY, newAcrosticState(), "еил", true).state;
    const twice = guess(DAY, once, "еил", true);
    expect(twice.verdict).toBe("already");
    expect(twice.state.guesses).toBe(1);
  });

  it("the day ends when every cell is open", () => {
    const one = guess(DAY, newAcrosticState(), "еил", true).state;
    expect(isComplete(DAY, one)).toBe(false);
    expect(isComplete(DAY, guess(DAY, one, "жена", true).state)).toBe(true);
  });
});
