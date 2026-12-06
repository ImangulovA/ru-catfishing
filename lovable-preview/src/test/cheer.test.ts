import { describe, expect, it } from "vitest";

import { cheerCount, mascotReact } from "@/lib/games/mascot-store";
import { HUB_GAMES } from "@/lib/hub/games";

describe("confetti on right answers", () => {
  it("fires on every right answer and every win, in every game", () => {
    for (const game of HUB_GAMES) {
      const before = cheerCount();
      mascotReact(game.id, "good");
      mascotReact(game.id, "win");

      expect(cheerCount()).toBe(before + 2);
    }
  });

  it("stays silent on a miss, a neutral step and a greeting", () => {
    const before = cheerCount();
    mascotReact("krugozor", "bad");
    mascotReact("krugozor", "step");
    mascotReact("krugozor", "hello");

    expect(cheerCount()).toBe(before);
  });
});
