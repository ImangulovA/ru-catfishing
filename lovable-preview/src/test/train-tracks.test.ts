import { describe, expect, it } from "vitest";

import {
  cellSides,
  isTrackSolved,
  lockedEdges,
  newTrackState,
  setEmptyMark,
  setRail,
  trackCounts,
} from "@/lib/games/train-tracks";
import type { TrackDay } from "@/lib/games/train-tracks";

// Day -1 of the original project.
const DAY: TrackDay = {
  colClues: [3, 3, 3, 3],
  cols: 4,
  exits: [
    [3, 0, "S"],
    [3, 1, "S"],
  ],
  givens: [
    [3, 0, "NS"],
    [3, 1, "ES"],
  ],
  rowClues: [2, 4, 2, 4],
  rows: 4,
  solution: [
    [3, 0, "NS"],
    [2, 0, "NS"],
    [1, 0, "ES"],
    [1, 1, "NW"],
    [0, 1, "ES"],
    [0, 2, "SW"],
    [1, 2, "NE"],
    [1, 3, "SW"],
    [2, 3, "NS"],
    [3, 3, "NW"],
    [3, 2, "EW"],
    [3, 1, "ES"],
  ],
  tier: "beginner",
};

describe("Train Tracks", () => {
  it("starts with the given rails and counts the entrance cells as track", () => {
    const state = newTrackState(DAY);

    expect(cellSides(DAY, new Set(state.edges), 3, 0).sides).toEqual(["N", "S"]);
    expect(trackCounts(DAY, new Set(state.edges)).rows).toEqual([0, 0, 1, 3]);
  });

  it("never erases a given rail", () => {
    const state = newTrackState(DAY);

    expect(setRail(state, DAY, [3, 0, "N"], false).edges).toEqual(state.edges);
    expect(setEmptyMark(state, DAY, [3, 0], true).blocked).toEqual([]);
  });

  it("is solved exactly when the drawn rails equal the solution", () => {
    let state = newTrackState(DAY);
    const rails: Array<readonly [number, number, "N" | "E" | "S" | "W"]> = [
      [2, 0, "N"],
      [1, 0, "E"],
      [1, 1, "N"],
      [0, 1, "E"],
      [0, 2, "S"],
      [1, 2, "E"],
      [1, 3, "S"],
      [2, 3, "S"],
      [3, 3, "W"],
    ];
    for (const rail of rails) {
      state = setRail(state, DAY, rail, true);
    }

    expect(state.done).toBe(true);
    expect(isTrackSolved(DAY, lockedEdges(DAY))).toBe(false);
    expect(setRail(state, DAY, [0, 0, "E"], true).done).toBe(false);
  });
});
