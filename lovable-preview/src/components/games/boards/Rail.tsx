import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";

/** A side of a cell a track leaves through. */
export type RailSide = "N" | "S" | "E" | "W";

const CENTRE = 50;
const REACH: Record<RailSide, readonly [number, number]> = {
  E: [100, 50],
  N: [50, 0],
  S: [50, 100],
  W: [0, 50],
};

function trackPaths(sides: ReadonlyArray<RailSide>): Array<string> {
  const [first, second] = sides;
  if (sides.length === 2 && first !== undefined && second !== undefined) {
    const from = REACH[first];
    const to = REACH[second];
    return [
      `M${String(from[0])} ${String(from[1])}Q${String(CENTRE)} ${String(CENTRE)} ${String(to[0])} ${String(to[1])}`,
    ];
  }
  return sides.map(
    (side) =>
      `M${String(CENTRE)} ${String(CENTRE)}L${String(REACH[side][0])} ${String(REACH[side][1])}`,
  );
}

export interface RailPieceProps {
  /** Sides the track leaves the cell through. */
  sides: ReadonlyArray<RailSide>;
  /** Whether the piece is given by the puzzle. */
  given: boolean;
  /** Whether the piece is a forbidden fork. */
  fork: boolean;
}

/**
 * A piece of railway inside a 100×100 cell: sleepers under two rails, straight or curved.
 *
 * @param props - Sides and state of the piece.
 * @returns SVG shapes to put inside the cell's drawing.
 */
export function RailPiece(props: RailPieceProps): ReactElement {
  const { sides, given, fork } = props;
  const state = cx(given && "kr-rail--given", fork && "kr-rail--fork");
  return (
    <>
      {trackPaths(sides).map((d) => (
        <g key={d} className={state}>
          <path className="kr-rail__ties" d={d} />
          <path className="kr-rail" d={d} />
          <path className="kr-rail__gap" d={d} />
        </g>
      ))}
    </>
  );
}
