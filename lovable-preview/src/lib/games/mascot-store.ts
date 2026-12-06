import { useSyncExternalStore } from "react";

import type { Occasion } from "@/lib/games/mascot-lines";

/** The pose of a mascot. */
export type Mood = "idle" | "good" | "bad";

/** How the mascot is reacting right now. */
export interface Speech {
  /** The pose. */
  mood: Mood;
  /** Grows with every reaction, so the same pose twice still counts as new. */
  id: number;
}

const MOODS: Readonly<Record<Occasion, Mood>> = {
  bad: "bad",
  good: "good",
  hello: "idle",
  step: "idle",
  win: "good",
};

interface Store {
  /** The current reaction. */
  speech: Speech | null;
  /** How many reactions there have been. */
  turn: number;
  /** How many right answers have been celebrated. */
  cheers: number;
  /** Components that follow the mascot. */
  listeners: Set<() => void>;
}

const store: Store = {
  cheers: 0,
  listeners: new Set(),
  speech: null,
  turn: 0,
};

function publish(speech: Speech | null): void {
  store.speech = speech;
  for (const listener of store.listeners) {
    listener();
  }
}

/**
 * Puts the mascot into a pose, without words.
 *
 * @param mood - The pose.
 */
export function mascotPose(mood: Mood): void {
  store.turn += 1;
  publish({ id: store.turn, mood });
}

/**
 * Makes a game's mascot react to a moment with a pose only: mascots never speak during play.
 *
 * @param _game - Game id, as on the hub.
 * @param occasion - The moment.
 */
export function mascotReact(_game: string, occasion: Occasion): void {
  if (occasion === "good" || occasion === "win") {
    store.cheers += 1;
  }
  if (occasion === "hello") {
    return;
  }
  mascotPose(MOODS[occasion]);
}

/**
 * Counts the right answers celebrated so far, in every game.
 *
 * @returns The count.
 */
export function cheerCount(): number {
  return store.cheers;
}

/** Returns the mascot to its calm pose. */
export function mascotHush(): void {
  if (store.speech !== null) {
    publish(null);
  }
}

function subscribe(listener: () => void): () => void {
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}

/**
 * Follows how the mascot is reacting.
 *
 * @returns The current reaction, or null when the mascot is calm.
 */
export function useMascotSpeech(): Speech | null {
  return useSyncExternalStore(
    subscribe,
    () => store.speech,
    () => null,
  );
}

/**
 * Follows the count of celebrated right answers: confetti fires each time it grows.
 *
 * @returns The count.
 */
export function useCheers(): number {
  return useSyncExternalStore(subscribe, cheerCount, () => 0);
}
