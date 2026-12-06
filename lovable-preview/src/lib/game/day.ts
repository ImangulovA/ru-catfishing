import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

const daySchema = z.object({
  day: z.string(),
  puzzles: z.array(
    z.object({
      accept: z.array(z.string()),
      categories: z.array(z.string()),
      difficulty: z.enum(["easy", "medium", "hard"]).optional(),
      reveal: z.string(),
    }),
  ),
});

export type Day = z.infer<typeof daySchema>;
export type Puzzle = Day["puzzles"][number];

/** Every day of the original project has ten articles. */
export const PUZZLES_PER_DAY = 10;

/**
 * Loads the articles of one day; the files are copies of the original project's days.
 *
 * @param index - Day index.
 * @returns The day.
 */
export async function fetchDay(index: number): Promise<Day> {
  const response = await fetch(`/days/day${String(index)}.json`);
  if (!response.ok) {
    throw new Error(`Day ${String(index)} did not load: ${String(response.status)}`);
  }
  return daySchema.parse(await response.json());
}

/**
 * Describes how to load and cache one day.
 *
 * @param index - Day index.
 * @returns Query options for the day.
 */
export function dayQuery(index: number): ReturnType<typeof queryOptions<Day>> {
  return queryOptions<Day>({
    queryFn: async () => {
      const day = await fetchDay(index);
      return day;
    },
    queryKey: ["kotoryb-day", index],
    staleTime: Infinity,
  });
}
