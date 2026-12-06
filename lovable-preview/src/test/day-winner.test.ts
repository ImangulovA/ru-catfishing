import { describe, expect, it } from "vitest";

import type { Result } from "@/lib/game/player";
import { dayWinner, shareText, winnerLine } from "@/lib/game/share";

function wins(count: number): Array<Result> {
  return Array.from({ length: count }, () => "win");
}

describe("who won the day in Которыб", () => {
  it("names the cat when the player took more than half of the points", () => {
    expect(dayWinner(["win", "win", "win", "lose"])).toBe("cat");
    expect(winnerLine(["win", "win", "win", "lose"])).toBe("Сегодня победил кот");
  });

  it("names the fish when the player took less than half", () => {
    expect(dayWinner(["win", "lose", "lose", null])).toBe("fish");
    expect(winnerLine(["half", "lose"])).toBe("Сегодня победил рыб");
  });

  it("calls exactly half a draw", () => {
    expect(dayWinner(["win", "lose"])).toBe("draw");
  });

  it("copies the link to the game, the score and the catch, with no comment on the result", () => {
    const text = shareText(7, { guesses: [], live: true, results: ["win", "half", "lose"] });

    expect(text).toBe("https://imangulov.uk/ru-catfishing · день 7 · 1,5/3\n🐱😼🐠");
  });

  it("adds a sign of joy only above eight points", () => {
    const nine = shareText(1, { guesses: [], live: true, results: [...wins(9), "lose"] });
    const eight = shareText(1, { guesses: [], live: true, results: [...wins(8), "lose", "lose"] });

    expect(nine.split("\n")[0]).toBe("https://imangulov.uk/ru-catfishing · день 1 · 9/10 🎉");
    expect(eight.split("\n")[0]).toBe("https://imangulov.uk/ru-catfishing · день 1 · 8/10");
  });
});
