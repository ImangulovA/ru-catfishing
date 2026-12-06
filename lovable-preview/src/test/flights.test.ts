import { describe, expect, it } from "vitest";

import {
  fly,
  MAX_FLIGHTS,
  nextHint,
  pattern,
  puzzleKey,
  replay,
  suggest,
  takeHint,
} from "@/lib/games/flights";
import type { City, Flight } from "@/lib/games/flights";

function city(idx: number, name: string, lat: number, lon: number): City {
  return {
    country: "Страна",
    idx,
    keys: [{ k: name.toUpperCase(), starts: [0] }],
    lat,
    lon,
    name,
    old: [],
  };
}

const MUNICH = city(0, "Мюнхен", 48.1, 11.6);
const MACAU = city(1, "Макао", 22.2, 113.5);
const MADRID = city(2, "Мадрид", 40.4, -3.7);
const OSLO = city(3, "Осло", 59.9, 10.7);
const CAIRO = city(4, "Каир", 30, 31.2);
const CITIES = [
  MUNICH,
  MACAU,
  MADRID,
  OSLO,
  CAIRO,
  ...Array.from({ length: 20 }, (_, n) =>
    city(5 + n, `Город${"а".repeat(n + 1)}`, -60 + n, -100 + n),
  ),
];
const KEY = puzzleKey(0);

function start(): Flight {
  const game = replay(CITIES, { mystery: 0, start: 1 }, 0, null);
  if (game === null) {
    throw new Error("no game");
  }
  return game;
}

describe("Куда летим?", () => {
  it("the start city costs no flight and gives no clue", () => {
    const game = start();
    expect(game.flights).toBe(0);
    expect(game.feed).toEqual([]);
  });

  it("a same-length city with matching letters gives first letter, exact length and positions", () => {
    const game = fly(start(), MADRID, KEY);
    expect(game.feed[0]?.texts).toEqual(["Начинается на М", "Ровно 6 букв"]);
    expect(pattern(game.k)).toBe("М _ _ _ _ _");
  });

  it("a flight with no new name clue gives one direction", () => {
    const game = fly(fly(start(), MADRID, KEY), CAIRO, KEY);
    const texts = game.feed[1]?.texts ?? [];
    expect(texts).toHaveLength(1);
    expect(["Севернее, чем Каир", "Западнее, чем Каир"]).toContain(texts[0]);
  });

  it("a shorter city narrows the length", () => {
    expect(fly(start(), OSLO, KEY).feed[0]?.texts).toEqual(["Больше, чем 4 буквы"]);
  });

  it("flying to the mystery city wins", () => {
    const game = fly(start(), MUNICH, KEY);
    expect(game.won).toBe(true);
    expect(game.flights).toBe(1);
  });

  it("a city cannot be visited twice, the start included", () => {
    const once = fly(start(), OSLO, KEY);
    expect(fly(once, OSLO, KEY)).toBe(once);
    expect(fly(once, MACAU, KEY)).toBe(once);
  });

  it(`the game is lost after ${String(MAX_FLIGHTS)} flights without the answer`, () => {
    let game = start();
    for (const next of CITIES.slice(2, 2 + MAX_FLIGHTS)) {
      game = fly(game, next, KEY);
    }
    expect(game.flights).toBe(MAX_FLIGHTS);
    expect(game.lost).toBe(true);
  });

  it("hints go length, then the earliest unknown letter, three at most, and cost no flight", () => {
    let game = start();
    expect(nextHint(game)).toBe("length");
    game = takeHint(game, KEY);
    expect(nextHint(game)).toBe("letter");
    game = takeHint(takeHint(game, KEY), KEY);
    expect(pattern(game.k)).toBe("М Ю _ _ _ _");
    expect(nextHint(game)).toBeNull();
    expect(game.flights).toBe(0);
  });

  it("a saved day is rebuilt from its moves", () => {
    const game = replay(CITIES, { mystery: 0, start: 1 }, 0, {
      events: [{ hint: true }, { fly: 3 }],
      gaveUp: true,
    });
    expect(game?.hints).toBe(1);
    expect(game?.current.name).toBe("Осло");
    expect(game?.lost).toBe(true);
  });

  it("search needs two letters and puts name starts first", () => {
    expect(suggest("м", CITIES)).toEqual([]);
    expect(suggest("ма", CITIES).map((found) => found.name)).toEqual(["Макао", "Мадрид"]);
  });
});
