import { describe, expect, it } from "vitest";

import {
  finishTitle,
  flightMs,
  ladderRunMs,
  poseAfter,
  prizeOf,
  routeAt,
  ZONES,
} from "@/lib/games/krillioner";

describe("«Кто хочет стать криллионером?»: rules of the animation", () => {
  it("runs the highlight 200 + 80 × N ms: 1.4 s to the top step, nothing for no prize", () => {
    expect(ladderRunMs(15)).toBe(1400);
    expect(ladderRunMs(1)).toBe(280);
    expect(ladderRunMs(0)).toBe(0);
  });

  it("pays 1 000 on step 5, 32 000 on step 10 and a million on step 15", () => {
    expect([prizeOf(0), prizeOf(1), prizeOf(5), prizeOf(10), prizeOf(15)]).toEqual([
      0, 100, 1000, 32_000, 1_000_000,
    ]);
  });

  it("shrugs up to 16 000 ₽, rejoices from 32 000 ₽ and is shocked by nothing", () => {
    expect([poseAfter(0), poseAfter(1), poseAfter(9), poseAfter(10), poseAfter(15)]).toEqual([
      "shock",
      "meh",
      "meh",
      "joy",
      "joy",
    ]);
  });

  it("names the day by its total", () => {
    expect(finishTitle(0)).toBe("Кресло заглохло");
    expect(finishTitle(99_999)).toBe("Попутчик");
    expect(finishTitle(100_000)).toBe("Скоростная полоса");
    expect(finishTitle(999_999)).toBe("Скоростная полоса");
    expect(finishTitle(1_000_000)).toBe("Миллионер");
    expect(finishTitle(6_999_999)).toBe("Миллионер");
    expect(finishTitle(7_000_000)).toBe("Криллионер");
  });

  it("puts the chair on the road by the day's total: desk at 0, palace only at seven millions", () => {
    expect(routeAt(0)).toBe(0);
    expect(routeAt(1000)).toBe(0.5);
    expect(routeAt(250_000)).toBe(4);
    expect(routeAt(1_000_000)).toBe(5);
    expect(routeAt(6_999_999)).toBeLessThan(9);
    expect(routeAt(7_000_000)).toBe(9);
    expect(routeAt(9_000_000)).toBe(9);
    expect(ZONES).toHaveLength(10);
  });

  it("flies longer for a million than for 4 000 ₽, stays put for nothing, at most seven seconds", () => {
    const small = flightMs(routeAt(4000) - routeAt(0), 7);
    const million = flightMs(routeAt(1_000_000) - routeAt(0), 15);
    expect(small).toBe(2057);
    expect(million).toBe(6300);
    expect(flightMs(0, 0)).toBe(0);
    expect(flightMs(routeAt(2_000_000) - routeAt(1_000_000), 15)).toBe(2850);
    expect(flightMs(9, 15)).toBe(7000);
  });
});
