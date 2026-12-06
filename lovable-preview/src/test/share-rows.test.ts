import { describe, expect, it } from "vitest";

import { emojiRows, flightSquares } from "@/lib/games/share-rows";

describe("results shared as emoji cells", () => {
  it("breaks the cells into rows of five", () => {
    expect(emojiRows(["a", "b", "c", "d", "e", "f"])).toBe("abcde\nf");
  });

  it("gives one square per flight, a plane for the winning one, and no empty cells", () => {
    expect(flightSquares([7000, 1500, 0], true)).toBe("🟥🟨✈️");
  });

  it("ends a lost day with a cross", () => {
    expect(flightSquares([400, 5000], false)).toBe("🟩🟧❌");
  });
});
