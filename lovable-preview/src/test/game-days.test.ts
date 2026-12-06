import { describe, expect, it } from "vitest";

import { archiveMonths, currentDay, formatDay, resolveDay } from "@/lib/game/calendar";
import { computeStats, emptyRecord, newPlayer } from "@/lib/game/player";
import type { DayRecord, Player, Result } from "@/lib/game/player";

const NOON = 12;
const DEC_4 = new Date(2026, 11, 4, NOON).getTime();
const DAY_OF_DEC_4 = 157;

function finished(results: ReadonlyArray<Result>, live = true): DayRecord {
  return { ...emptyRecord(live), results: [...results] };
}

function wins(count: number): Array<Result> {
  return Array.from({ length: 10 }, (_, index) => (index < count ? "win" : "lose"));
}

function playerWith(days: Player["days"]): Player {
  return { ...newPlayer(), days };
}

describe("day numbering", () => {
  it("counts 4 December 2026 as day 157, as the original project does", () => {
    expect(currentDay(DEC_4)).toBe(DAY_OF_DEC_4);
    expect(formatDay(DAY_OF_DEC_4)).toBe("4 декабря 2026");
    expect(formatDay(0)).toBe("30 июня 2026");
  });

  it("opens an archive day when asked and never a future one", () => {
    expect(resolveDay(100, DEC_4)).toBe(100);
    expect(resolveDay(DAY_OF_DEC_4 + 1, DEC_4)).toBe(DAY_OF_DEC_4);
    expect(resolveDay(undefined, DEC_4)).toBe(DAY_OF_DEC_4);
  });
});

describe("statistics", () => {
  it("keeps the streak while today is not finished yet and breaks it after a missed day", () => {
    const player = playerWith({
      "154": finished(wins(5)),
      "155": finished(wins(6)),
      "156": finished(wins(7)),
    });
    expect(computeStats(player, DAY_OF_DEC_4).streak).toBe(3);
    expect(computeStats(player, DAY_OF_DEC_4 + 1).streak).toBe(0);
    expect(computeStats(player, DAY_OF_DEC_4 + 1).maxStreak).toBe(3);
  });

  it("scores a claimed answer as half a point and ignores unfinished days", () => {
    const withHalf: Array<Result> = ["win", "half", ...wins(0).slice(2)];
    const player = playerWith({
      "10": finished(withHalf),
      "11": finished(wins(10), false),
      "12": { ...emptyRecord(true), results: ["win", ...emptyRecord(true).results.slice(1)] },
    });
    const stats = computeStats(player, DAY_OF_DEC_4);
    expect(stats.finished).toBe(2);
    expect(stats.average).toBe(5.75);
    expect(stats.bestDay?.index).toBe(11);
    expect(stats.worstDay?.index).toBe(10);
    expect(stats.perfect).toBe(1);
    expect(stats.onDate).toBe(1);
    expect(stats.later).toBe(1);
    expect({ halves: stats.halves, misses: stats.misses, wins: stats.wins }).toEqual({
      halves: 1,
      misses: 8,
      wins: 11,
    });
  });

  it("lays the archive out as months, newest first, weeks starting on Monday", () => {
    // Day 0 is Monday 30 November 2026; day 5 is Saturday 5 December.
    const months = archiveMonths({ day: 30, month: 10, year: 2026 }, 5);

    expect(months.map((month) => month.first.getMonth())).toEqual([11, 10]);
    expect(months[1]?.weeks).toEqual([[{ date: 30, index: 0 }, null, null, null, null, null, null]]);
    expect(months[0]?.weeks[0]).toEqual([
      null,
      { date: 1, index: 1 },
      { date: 2, index: 2 },
      { date: 3, index: 3 },
      { date: 4, index: 4 },
      { date: 5, index: 5 },
      null,
    ]);
  });
});
