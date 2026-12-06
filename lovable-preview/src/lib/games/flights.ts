import { z } from "zod";

/** At most this many flights a day; the game is lost when the last one misses. */
export const MAX_FLIGHTS = 15;
/** Free hints a day. */
export const MAX_HINTS = 3;
const EARTH_KM = 6371.0088;
const AXIS_SEED = 9301;
const OTHER = /[^А-Я]+/gu;

const citySchema = z.object({
  country: z.string(),
  keys: z.array(z.object({ k: z.string(), starts: z.array(z.number()) })),
  lat: z.number(),
  lon: z.number(),
  name: z.string(),
  old: z.array(z.string()),
});

/** Cities and the schedule of days, as shipped in `public/games/kuda-letim/data.json`. */
export const flightsDataSchema = z.object({
  cities: z.array(citySchema),
  days: z.record(z.string(), z.object({ mystery: z.number().int(), start: z.number().int() })),
});
export type FlightsData = z.infer<typeof flightsDataSchema>;

/** A city with its place in the list (the list is sorted by fame). */
export type City = z.infer<typeof citySchema> & { idx: number };

const eventSchema = z.union([
  z.object({ fly: z.number().int() }),
  z.object({ hint: z.literal(true) }),
]);

/** Saved state of a day: the moves in order; the game is replayed from them. */
export const flightsStateSchema = z.object({ events: z.array(eventSchema), gaveUp: z.boolean() });
export type FlightsState = z.infer<typeof flightsStateSchema>;
export type FlightEvent = z.infer<typeof eventSchema>;

/** What the player knows about the mystery city. */
export interface Knowledge {
  first: string | null;
  last: string | null;
  length: number | null;
  minLen: number;
  maxLen: number | null;
  letters: ReadonlyMap<number, string>;
  latLo: number;
  latHi: number;
  lonLo: number;
  lonHi: number;
}

/** One line group of the clue feed. */
export interface FeedItem {
  /** Flight or hint. */
  kind: "flight" | "hint";
  /** Number of the flight or hint. */
  n: number;
  /** City flown to; null for a hint. */
  city: City | null;
  /** Length of the leg in km; 0 for a hint. */
  leg: number;
  /** Clue lines. */
  texts: ReadonlyArray<string>;
}

/** The game rebuilt from its moves. */
export interface Flight {
  mystery: City;
  start: City;
  current: City;
  visited: ReadonlyArray<City>;
  k: Knowledge;
  feed: ReadonlyArray<FeedItem>;
  km: number;
  flights: number;
  hints: number;
  won: boolean;
  lost: boolean;
}

type Direction = "N" | "S" | "E" | "W";
type Axis = "NS" | "EW";
const DIRECTION_RU: Record<Direction, string> = {
  E: "Восточнее",
  N: "Севернее",
  S: "Южнее",
  W: "Западнее",
};

/**
 * Folds a name to upper-case Russian letters; ё counts as е, spaces and hyphens are dropped.
 *
 * @param text - A city name or typed text.
 * @returns Letters only.
 */
export function norm(text: string): string {
  return text.toUpperCase().replaceAll("Ё", "Е").replaceAll(OTHER, "");
}

/**
 * Says a number of letters in Russian.
 *
 * @param count - Number of letters.
 * @returns For example «5 букв».
 */
export function lettersRu(count: number): string {
  const ones = count % 10;
  const tens = count % 100;
  if (ones === 1 && tens !== 11) {
    return `${String(count)} буква`;
  }
  if (ones >= 2 && ones <= 4 && !(tens >= 12 && tens <= 14)) {
    return `${String(count)} буквы`;
  }
  return `${String(count)} букв`;
}

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Great-circle distance between two points.
 *
 * @param from - First point.
 * @param to - Second point.
 * @returns Distance in km.
 */
export function distanceKm(
  from: Readonly<{ lat: number; lon: number }>,
  to: Readonly<{ lat: number; lon: number }>,
): number {
  const lat1 = radians(from.lat);
  const lat2 = radians(to.lat);
  const half =
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(radians(to.lon - from.lon) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(half)));
}

function newKnowledge(): Knowledge {
  return {
    first: null,
    last: null,
    latHi: 90,
    latLo: -90,
    length: null,
    letters: new Map(),
    lonHi: 180,
    lonLo: -180,
    maxLen: null,
    minLen: 1,
  };
}

/**
 * Lists the letters known by position, counting the first and last letters.
 *
 * @param k - What is known.
 * @returns Letters by zero-based position.
 */
export function knownPositions(k: Knowledge): Map<number, string> {
  const out = new Map(k.letters);
  if (k.first !== null && !out.has(0)) {
    out.set(0, k.first);
  }
  if (k.last !== null && k.length !== null && !out.has(k.length - 1)) {
    out.set(k.length - 1, k.last);
  }
  return out;
}

/**
 * Shows the name as a pattern once its length is known.
 *
 * @param k - What is known.
 * @returns For example «М _ _ _ _ Н», or null while the length is unknown.
 */
export function pattern(k: Knowledge): string | null {
  if (k.length === null) {
    return null;
  }
  const known = knownPositions(k);
  return Array.from({ length: k.length }, (_, index) => known.get(index) ?? "_").join(" ");
}

interface LengthClue {
  k: Knowledge;
  text: string | null;
}

function lengthClue(guess: string, mystery: string, k: Knowledge): LengthClue {
  if (k.length !== null) {
    return { k, text: null };
  }
  let next = k;
  let text: string | null = null;
  if (guess.length === mystery.length) {
    next = { ...k, length: mystery.length, maxLen: mystery.length, minLen: mystery.length };
    text = `Ровно ${lettersRu(mystery.length)}`;
  } else if (mystery.length > guess.length && guess.length + 1 > k.minLen) {
    next = { ...k, minLen: guess.length + 1 };
    text = `Больше, чем ${lettersRu(guess.length)}`;
  } else if (mystery.length < guess.length && (k.maxLen === null || guess.length - 1 < k.maxLen)) {
    next = { ...k, maxLen: guess.length - 1 };
    text = `Меньше, чем ${lettersRu(guess.length)}`;
  }
  if (next.length === null && next.maxLen !== null && next.minLen === next.maxLen) {
    next = { ...next, length: next.minLen };
  }
  return { k: next, text };
}

interface NameClues {
  k: Knowledge;
  texts: Array<string>;
}

function nameClues(guessName: string, mysteryName: string, start: Knowledge): NameClues {
  const guess = norm(guessName);
  const mystery = norm(mysteryName);
  const texts: Array<string> = [];
  const firstLetter = mystery.charAt(0);
  const lastLetter = mystery.at(-1) ?? "";
  const both = guess !== "" && mystery !== "";
  const newFirst = both && guess.startsWith(firstLetter) && start.first === null;
  const newLast = both && guess.endsWith(lastLetter) && start.last === null;
  let k: Knowledge = {
    ...start,
    first: newFirst ? firstLetter : start.first,
    last: newLast ? lastLetter : start.last,
  };
  if (newFirst && newLast) {
    texts.push(`Начинается на ${firstLetter}, заканчивается на ${lastLetter}`);
  } else if (newFirst) {
    texts.push(`Начинается на ${firstLetter}`);
  } else if (newLast) {
    texts.push(`Заканчивается на ${lastLetter}`);
  }
  const length = lengthClue(guess, mystery, k);
  k = length.k;
  if (length.text !== null) {
    texts.push(length.text);
  }
  if (k.length !== null && guess.length === k.length) {
    const known = knownPositions(k);
    const fresh = Array.from({ length: k.length }, (_, index) => index).filter(
      (index) => guess.charAt(index) === mystery.charAt(index) && !known.has(index),
    );
    if (fresh.length > 0) {
      const letters = new Map(k.letters);
      for (const index of fresh) {
        letters.set(index, mystery.charAt(index));
      }
      k = { ...k, letters };
      const said = fresh
        .map((index) => `${String(index + 1)}-я буква ${mystery.charAt(index)}`)
        .join(", ");
      texts.push(`${said} · Шаблон: ${pattern(k) ?? ""}`);
    }
  }
  return { k, texts };
}

function narrowingAxes(guess: City, k: Knowledge): Array<Axis> {
  const axes: Array<Axis> = [];
  if (k.latLo < guess.lat && guess.lat < k.latHi) {
    axes.push("NS");
  }
  if (k.lonLo < guess.lon && guess.lon < k.lonHi) {
    axes.push("EW");
  }
  return axes;
}

function chooseAxis(axes: ReadonlyArray<Axis>, index: number, name: string, key: string): Axis {
  const [first, second] = axes;
  if (first === undefined) {
    return "NS";
  }
  if (second === undefined) {
    return first;
  }
  const seed =
    index * AXIS_SEED + (name.codePointAt(0) ?? 32) + (key.codePointAt(key.length - 1) ?? 32);
  return seed % 2 === 0 ? first : second;
}

interface DirectionClue {
  k: Knowledge;
  text: string;
}

function directionClue(guess: City, mystery: City, axis: Axis, k: Knowledge): DirectionClue {
  let direction: Direction;
  let next: Knowledge;
  if (axis === "NS") {
    direction = mystery.lat > guess.lat ? "N" : "S";
    next =
      direction === "N"
        ? { ...k, latLo: Math.max(k.latLo, guess.lat) }
        : { ...k, latHi: Math.min(k.latHi, guess.lat) };
  } else {
    direction = mystery.lon >= guess.lon ? "E" : "W";
    next =
      direction === "E"
        ? { ...k, lonLo: Math.max(k.lonLo, guess.lon) }
        : { ...k, lonHi: Math.min(k.lonHi, guess.lon) };
  }
  return { k: next, text: `${DIRECTION_RU[direction]}, чем ${guess.name}` };
}

/**
 * Tells whether the day is over.
 *
 * @param game - The game.
 * @returns True after a win or a loss.
 */
export function isOver(game: Flight): boolean {
  return game.won || game.lost;
}

/**
 * Flies to a city: name clues if any are new, else one direction, else nothing new.
 *
 * @param game - The game.
 * @param guess - City to fly to.
 * @param key - Puzzle key of the day, which seeds the choice of direction.
 * @returns The game after the flight; unchanged when the flight is not allowed.
 */
export function fly(game: Flight, guess: City, key: string): Flight {
  if (isOver(game) || game.visited.some((city) => city.idx === guess.idx)) {
    return game;
  }
  const leg = Math.round(distanceKm(game.current, guess));
  const flights = game.flights + 1;
  const solved =
    guess.idx === game.mystery.idx ||
    (norm(guess.name) === norm(game.mystery.name) && distanceKm(guess, game.mystery) < 1);
  let k = game.k;
  let texts: Array<string> = [];
  if (!solved) {
    const named = nameClues(guess.name, game.mystery.name, k);
    k = named.k;
    texts = named.texts;
    if (texts.length === 0) {
      const axes = narrowingAxes(guess, k);
      if (axes.length > 0) {
        const clue = directionClue(
          guess,
          game.mystery,
          chooseAxis(axes, game.flights, norm(guess.name), key),
          k,
        );
        k = clue.k;
        texts = [clue.text];
      } else {
        texts = ["Ничего нового"];
      }
    }
  }
  return {
    ...game,
    current: guess,
    feed: [...game.feed, { city: guess, kind: "flight", leg, n: flights, texts }],
    flights,
    k,
    km: game.km + leg,
    lost: !solved && flights >= MAX_FLIGHTS,
    visited: [...game.visited, guess],
    won: solved,
  };
}

/**
 * Names the hint the next press would give: the first kind of information still missing.
 *
 * @param game - The game.
 * @returns Kind of hint, or null when none is left.
 */
export function nextHint(game: Flight): "length" | "letter" | "direction" | null {
  if (game.hints >= MAX_HINTS || isOver(game)) {
    return null;
  }
  if (game.k.length === null) {
    return "length";
  }
  if (knownPositions(game.k).size < game.k.length) {
    return "letter";
  }
  return narrowingAxes(game.current, game.k).length > 0 ? "direction" : null;
}

/**
 * Uses one free hint.
 *
 * @param game - The game.
 * @param key - Puzzle key of the day.
 * @returns The game after the hint; unchanged when no hint is left.
 */
export function takeHint(game: Flight, key: string): Flight {
  const kind = nextHint(game);
  if (kind === null) {
    return game;
  }
  const mystery = norm(game.mystery.name);
  let k = game.k;
  let text: string;
  if (kind === "length") {
    k = { ...k, length: mystery.length, maxLen: mystery.length, minLen: mystery.length };
    text = `Ровно ${lettersRu(mystery.length)}`;
  } else if (kind === "letter") {
    const known = knownPositions(k);
    let index = 0;
    while (known.has(index)) {
      index += 1;
    }
    const letter = mystery.charAt(index);
    const letters = new Map([...k.letters, [index, letter]]);
    k = {
      ...k,
      first: index === 0 ? letter : k.first,
      last: index === mystery.length - 1 ? letter : k.last,
      letters,
    };
    text = `${String(index + 1)}-я буква ${letter} · Шаблон: ${pattern(k) ?? ""}`;
  } else {
    const axis = chooseAxis(
      narrowingAxes(game.current, k),
      game.hints,
      norm(game.current.name),
      key,
    );
    const clue = directionClue(game.current, game.mystery, axis, k);
    k = clue.k;
    text = clue.text;
  }
  const hints = game.hints + 1;
  return {
    ...game,
    feed: [...game.feed, { city: null, kind: "hint", leg: 0, n: hints, texts: [text] }],
    hints,
    k,
  };
}

/**
 * Rebuilds the game of a day from its saved moves.
 *
 * @param cities - All cities, by fame.
 * @param schedule - Mystery and start city of the day.
 * @param day - Day index.
 * @param state - Saved moves, or null for a fresh day.
 * @returns The game, or null when the day's cities are missing.
 */
export function replay(
  cities: ReadonlyArray<City>,
  schedule: Readonly<{ mystery: number; start: number }>,
  day: number,
  state: FlightsState | null,
): Flight | null {
  const mystery = cities[schedule.mystery];
  const start = cities[schedule.start];
  if (mystery === undefined || start === undefined) {
    return null;
  }
  const key = puzzleKey(day);
  let game: Flight = {
    current: start,
    feed: [],
    flights: 0,
    hints: 0,
    k: newKnowledge(),
    km: 0,
    lost: false,
    mystery,
    start,
    visited: [start],
    won: false,
  };
  for (const event of state?.events ?? []) {
    if ("fly" in event) {
      const city = cities[event.fly];
      game = city === undefined ? game : fly(game, city, key);
    } else {
      game = takeHint(game, key);
    }
  }
  return state?.gaveUp === true && !game.won ? { ...game, lost: true } : game;
}

/**
 * Builds the puzzle key of a day; it seeds the choice between north-south and east-west clues.
 *
 * @param day - Day index.
 * @returns The key.
 */
export function puzzleKey(day: number): string {
  return `worldplay-ru-${String(day)}`;
}

/**
 * Finds cities for typed text: names starting with it first, then other word starts, then inner matches,
 * then cities of a matching country; equal matches go by fame.
 *
 * @param query - Typed text.
 * @param cities - All cities, by fame.
 * @returns Matching cities, best first; empty under two letters.
 */
export function suggest(query: string, cities: ReadonlyArray<City>): Array<City> {
  const typed = norm(query);
  if (typed.length < 2) {
    return [];
  }
  const tier = (city: City): number => {
    let best = 4;
    for (const key of city.keys) {
      if (key.k.startsWith(typed)) {
        return 0;
      }
      if (key.starts.slice(1).some((at) => key.k.startsWith(typed, at))) {
        best = Math.min(best, 1);
      } else if (key.k.includes(typed)) {
        best = Math.min(best, 2);
      }
    }
    return best === 4 && norm(city.country).startsWith(typed) ? 3 : best;
  };
  return cities
    .flatMap((city) => {
      const found = tier(city);
      return found < 4 ? [{ city, tier: found }] : [];
    })
    .toSorted((left, right) => left.tier - right.tier || left.city.idx - right.city.idx)
    .map((hit) => hit.city);
}

/**
 * Finds the city typed in full: its name, another spelling or an old name.
 *
 * @param text - Typed text.
 * @param cities - All cities, by fame.
 * @returns The most famous exact match, or null.
 */
export function matchExact(text: string, cities: ReadonlyArray<City>): City | null {
  const typed = norm(text);
  if (typed === "") {
    return null;
  }
  return (
    cities.find((city) => city.keys.some((key) => key.k === typed) || city.old.includes(typed)) ??
    null
  );
}
