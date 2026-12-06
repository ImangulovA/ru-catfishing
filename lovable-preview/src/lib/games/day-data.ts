import type { z } from "zod";

/** How to load and cache one day of a game. */
export interface DayQuery<Day> {
  /** Cache key. */
  queryKey: ReadonlyArray<string | number>;
  /** Loads and validates the day. */
  queryFn: () => Promise<Day>;
  /** A day never changes once loaded. */
  staleTime: number;
}

/**
 * Describes how to load and cache one day of a game; the files are copies of the original project's days.
 *
 * @param game - Folder of the game under `public/games`.
 * @param index - Day index.
 * @param schema - Shape of the day.
 * @returns Query options for the day.
 */
export function gameDayQuery<Day>(
  game: string,
  index: number,
  schema: z.ZodType<Day>,
): DayQuery<Day> {
  return {
    queryFn: async () => {
      const response = await fetch(`/games/${game}/day${String(index)}.json`);
      if (!response.ok) {
        throw new Error(`${game} day ${String(index)} did not load: ${String(response.status)}`);
      }
      return schema.parse(await response.json());
    },
    queryKey: ["game-day", game, index],
    staleTime: Infinity,
  };
}
