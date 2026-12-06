import { describe, expect, it } from "vitest";

import {
  matches,
  maskHint,
  newKrugozorState,
  leftInGroups,
  orbParts,
  orbsOf,
  sortCard,
  submitAnswer,
  thresholds,
  triedPartners,
  tryPair,
} from "@/lib/games/krugozor";
import type { KrugozorDay } from "@/lib/games/krugozor";

const base = { id: "q", prompt: "", section: "", title: "" };
const DAY: KrugozorDay = {
  puzzles: [
    {
      ...base,
      engine: "pairs",
      left: ["a", "b", "c"],
      lorder: [0, 1, 2],
      right: ["x", "y", "z"],
      rorder: [0, 1, 2],
    },
    {
      ...base,
      cards: Array.from({ length: 12 }, (_, index) => ({ g: index % 2, t: String(index) })),
      engine: "groups",
      labels: ["да", "нет"],
    },
    { ...base, engine: "input", items: [{ a: "Менделеев", q: "?" }] },
  ],
};
const [pairs, groups, input] = DAY.puzzles;
const fresh = newKrugozorState(DAY).quizzes[0];

describe("Кругозор", () => {
  it("gives orbs for 2, 5 and 10 right answers, and by thirds in short quizzes", () => {
    expect(thresholds(12)).toEqual([2, 5, 10]);
    expect(thresholds(3)).toEqual([1, 2, 3]);
  });

  it("takes one heart for a wrong pair and nothing for trying it again", () => {
    if (pairs === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    const once = tryPair(pairs, fresh, 0, 1);

    expect(once.hearts).toBe(2);
    expect(tryPair(pairs, once, 0, 1).hearts).toBe(2);
    expect(orbsOf(pairs, tryPair(pairs, once, 0, 0))).toBe(1);
  });

  it("remembers which partners were already missed with an item, on both sides", () => {
    if (pairs === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    const state = tryPair(pairs, tryPair(pairs, fresh, 0, 1), 2, 1);

    expect(triedPartners(state, "left", 0)).toEqual([1]);
    expect(triedPartners(state, "right", 1)).toEqual([0, 2]);
    expect(triedPartners(state, "left", 1)).toEqual([]);
  });

  it("shows how many cards of each category are left: 6 and 6 at the start", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    expect(leftInGroups(groups, fresh)).toEqual([6, 6]);

    const state = sortCard(groups, sortCard(groups, fresh, 0, false), 1, true);

    expect(leftInGroups(groups, state)).toEqual([5, 5]);
  });

  it("fills an orb in parts: half after 1 of 2, a third after 3 of 5", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    let state = sortCard(groups, fresh, 0, true);

    expect(orbParts(groups, state)).toEqual([
      { filled: 1, of: 2 },
      { filled: 0, of: 1 },
      { filled: 0, of: 1 },
    ]);

    state = sortCard(groups, sortCard(groups, state, 1, true), 2, true);

    expect(orbParts(groups, state)).toEqual([
      { filled: 1, of: 1 },
      { filled: 1, of: 3 },
      { filled: 0, of: 1 },
    ]);
  });

  it("freezes the score when the hearts run out; later answers do not count", () => {
    if (groups === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    let state = sortCard(groups, fresh, 0, true);
    state = sortCard(groups, state, 1, true);
    for (const card of [2, 3, 4]) {
      state = sortCard(groups, state, card, false);
    }

    expect(state.done).toBe(true);
    expect(state.scored).toBe(2);
    expect(
      orbsOf(
        groups,
        sortCard(groups, sortCard(groups, sortCard(groups, state, 5, true), 6, true), 7, true),
      ),
    ).toBe(1);
  });

  it("forgives small typos and ё, and a repeated wrong answer costs nothing", () => {
    if (input === undefined || fresh === undefined || input.engine !== "input") {
      throw new Error("fixture");
    }
    const [item] = input.items;
    if (item === undefined) {
      throw new Error("fixture");
    }

    expect(matches("менделев", "Менделеев")).toBe(true);
    expect(matches("ежик", "Ёжик")).toBe(true);
    expect(matches("кот", "Кит")).toBe(false);
    const wrong = submitAnswer(input, fresh, 0, item, "Ломоносов");

    expect(wrong.state.hearts).toBe(2);
    expect(submitAnswer(input, wrong.state, 0, item, "ломоносов").verdict).toBe("repeat");
    expect(maskHint("Кот", 1)).toBe("_ _ _");
    expect(maskHint("Кот", 2)).toBe("К _ _");
  });
});
