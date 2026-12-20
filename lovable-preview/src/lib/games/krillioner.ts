/** One stretch of the road from the host's desk to the palace. */
export interface Zone {
  /** File name of the background picture. */
  id: string;
  /** Name of the place. */
  name: string;
  /** Roubles of the day's total with which the chair stands in the middle of this stretch. */
  from: number;
}

/** The road in the order the chair passes it; the last stretch is reached only with seven millions. */
export const ZONES: ReadonlyArray<Zone> = [
  { from: 0, id: "zone-0-desk", name: "Стол ведущего" },
  { from: 2000, id: "zone-1-cameras", name: "Камеры и софиты" },
  { from: 16_000, id: "zone-2-hall", name: "Зрительный зал" },
  { from: 64_000, id: "zone-3-backstage", name: "Закулисье" },
  { from: 250_000, id: "zone-4-parking", name: "Парковка телецентра" },
  { from: 1_000_000, id: "zone-5-street", name: "Улица у телецентра" },
  { from: 2_500_000, id: "zone-6-highway", name: "Шоссе" },
  { from: 4_000_000, id: "zone-7-suburb", name: "Въезд в город" },
  { from: 5_500_000, id: "zone-8-centre", name: "Центр города" },
  { from: 7_000_000, id: "zone-9-palace", name: "Дворец и Биг-Бен" },
];

/** Tasks in a day. */
export const TASKS = 7;

/** Prizes of the fifteen steps, bottom to top, in roubles. */
export const LADDER: ReadonlyArray<number> = [
  100, 200, 300, 500, 1000, 2000, 4000, 8000, 16_000, 32_000, 64_000, 125_000, 250_000, 500_000,
  1_000_000,
];

/** Steps drawn as milestones. */
export const MILESTONES: ReadonlyArray<number> = [5, 10];

const RUN_BASE_MS = 200;
const RUN_STEP_MS = 80;
const JOY_FROM = 10;
const MILLION = 1_000_000;
const FLY_BASE_MS = 800;
const FLY_ZONE_MS = 1100;
const FLY_STEP_BASE_MS = 600;
const FLY_STEP_MS = 150;
const FLY_MAX_MS = 7000;
const FAST_LANE = 100_000;

/**
 * The prize of a step of the ladder.
 *
 * @param step - Step from 1 to 15, or 0 for an answer that earned nothing.
 * @returns Roubles.
 */
export function prizeOf(step: number): number {
  return LADDER[step - 1] ?? 0;
}

/**
 * How long the highlight runs up the ladder before it stops on the earned step.
 *
 * @param step - Step from 1 to 15, or 0 for an answer that earned nothing.
 * @returns Milliseconds.
 */
export function ladderRunMs(step: number): number {
  return step <= 0 ? 0 : RUN_BASE_MS + RUN_STEP_MS * step;
}

/** A pose of the shrimp. */
export type Pose = "think" | "joy" | "meh" | "shock" | "hold";

/**
 * The pose the shrimp takes once the ladder stops.
 *
 * @param step - Step from 1 to 15, or 0 for an answer that earned nothing.
 * @returns Shock for nothing, joy from 32 000 ₽ up, a shrug below.
 */
export function poseAfter(step: number): Pose {
  if (step <= 0) {
    return "shock";
  }
  return step >= JOY_FROM ? "joy" : "meh";
}

/**
 * The title of a finished day in the «Самый редкий» mode.
 *
 * @param total - Roubles earned over the day.
 * @returns The title.
 */
export function finishTitle(total: number): string {
  if (total <= 0) {
    return "Кресло заглохло";
  }
  if (total < FAST_LANE) {
    return "Попутчик";
  }
  if (total < MILLION) {
    return "Скоростная полоса";
  }
  return total < MILLION * TASKS ? "Миллионер" : "Криллионер";
}

/**
 * Where on the road the chair stands with a day's total.
 *
 * @param total - Roubles earned over the day.
 * @returns Stretches from the host's desk: 0 at the desk, a fraction between two stretches,
 *   9 at the palace for seven millions or more.
 */
export function routeAt(total: number): number {
  const last = ZONES.length - 1;
  for (let index = 0; index < last; index += 1) {
    const here = ZONES[index];
    const next = ZONES[index + 1];
    if (here !== undefined && next !== undefined && total < next.from) {
      return index + Math.max(0, total - here.from) / (next.from - here.from);
    }
  }
  return last;
}

/**
 * How long the chair flies after an answer: longer for a longer way and for a higher step.
 *
 * @param distance - Stretches of the road to fly, from `routeAt`.
 * @param step - Step from 1 to 15 the answer earned.
 * @returns Milliseconds, 0 when the chair stays, never more than seven seconds.
 */
export function flightMs(distance: number, step: number): number {
  if (distance <= 0) {
    return 0;
  }
  const byWay = FLY_BASE_MS + FLY_ZONE_MS * distance;
  const byStep = FLY_STEP_BASE_MS + FLY_STEP_MS * step;
  return Math.min(FLY_MAX_MS, Math.round(Math.max(byWay, byStep)));
}
