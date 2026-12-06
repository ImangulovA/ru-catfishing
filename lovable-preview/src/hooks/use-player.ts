import { useCallback, useEffect, useState } from "react";

import { loadPlayer, savePlayer } from "@/lib/game/player";
import type { Player } from "@/lib/game/player";

export interface PlayerStore {
  /** Saved player, or null until this browser's storage has been read. */
  player: Player | null;
  /** Current time in ms since epoch, refreshed every minute; null until the page runs in the browser. */
  now: number | null;
  /** Replaces the player and saves it. */
  setPlayer: (next: Player) => void;
}

const MINUTE_MS = 60_000;

/**
 * Keeps the player's progress in this browser, together with the browser's clock.
 *
 * @returns The player, the current time and a setter that saves.
 */
export function usePlayer(): PlayerStore {
  const [player, setState] = useState<Player | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setState(loadPlayer());
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, MINUTE_MS);
    return (): void => {
      window.clearInterval(timer);
    };
  }, []);

  const setPlayer = useCallback((next: Player): void => {
    savePlayer(next);
    setState(next);
  }, []);

  return { now, player, setPlayer };
}
