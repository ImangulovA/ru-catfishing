import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

import { dayIndexSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import { entryOf, loadProgress, saveProgress, withEntry } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";

export interface GameDay<State> {
  /** Today's day index, or null until the page runs in the browser. */
  day: number | null;
  /** Saved state of today, or null when the day was not started (or not read yet). */
  state: State | null;
  /** Whether today is finished. */
  finished: boolean;
  /** Whether the player has seen this game's rules. */
  rulesSeen: boolean;
  /** Whether the browser's storage has been read. */
  ready: boolean;
  /** Saves the state of today; pass a summary when the day is finished. */
  save: (state: State, summary?: string) => void;
  /** Marks the rules as seen. */
  dismissRules: () => void;
  /** Forgets today, so it can be played again. */
  reset: () => void;
}

const jsonSchema = z.json();

/**
 * Keeps today's state of one game in this browser.
 *
 * @param game - Game id.
 * @param anchor - Date of the game's day 0.
 * @param schema - Shape of the game's saved state.
 * @param requested - Day asked for in the address, for reviewing other days; today otherwise.
 * @returns Today's day, its state and the ways to change it.
 */
export function useGameDay<State>(
  game: string,
  anchor: Readonly<Anchor>,
  schema: z.ZodType<State>,
  requested?: number,
): GameDay<State> {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [day, setDay] = useState<number | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
    setDay(requested ?? dayIndexSince(anchor, Date.now()));
  }, [anchor, requested]);

  const update = useCallback((change: (current: Progress) => Progress): void => {
    const next = change(loadProgress());
    saveProgress(next);
    setProgress(next);
  }, []);

  const save = useCallback(
    (state: State, summary?: string): void => {
      if (day !== null) {
        const entry = {
          finished: summary !== undefined,
          state: jsonSchema.parse(state),
          summary: summary ?? "",
        };
        update((current) => withEntry(current, game, day, entry));
      }
    },
    [day, game, update],
  );

  const reset = useCallback((): void => {
    if (day !== null) {
      update((current) => withEntry(current, game, day, null));
    }
  }, [day, game, update]);

  const dismissRules = useCallback((): void => {
    update((current) =>
      current.rulesSeen.includes(game)
        ? current
        : { ...current, rulesSeen: [...current.rulesSeen, game] },
    );
  }, [game, update]);

  const entry = progress === null || day === null ? null : entryOf(progress, game, day);
  const parsed = entry === null ? null : schema.safeParse(entry.state);
  return {
    day,
    dismissRules,
    finished: entry?.finished ?? false,
    ready: progress !== null && day !== null,
    reset,
    rulesSeen: progress?.rulesSeen.includes(game) ?? false,
    save,
    state: parsed !== null && parsed.success ? parsed.data : null,
  };
}
