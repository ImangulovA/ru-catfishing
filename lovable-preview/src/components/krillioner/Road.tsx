import type { ReactElement } from "react";

import desk from "@/assets/krillioner/animated-zone-0-desk.webp";
import cameras from "@/assets/krillioner/animated-zone-1-cameras.webp";
import hall from "@/assets/krillioner/animated-zone-2-hall.webp";
import backstage from "@/assets/krillioner/animated-zone-3-backstage.webp";
import parking from "@/assets/krillioner/animated-zone-4-parking.webp";
import street from "@/assets/krillioner/animated-zone-5-street.webp";
import highway from "@/assets/krillioner/animated-zone-6-highway.webp";
import suburb from "@/assets/krillioner/animated-zone-7-suburb.webp";
import centre from "@/assets/krillioner/animated-zone-8-centre.webp";
import palace from "@/assets/krillioner/animated-zone-9-palace.webp";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { ZONES } from "@/lib/games/krillioner";

/** Height of the road in its own units; the stage is this high. */
export const ROAD_HEIGHT = 560;
/** Width of one picture of the road, in the same units. */
export const TILE_WIDTH = 2096;

const OVERLAP = 160;
const PANEL = 2240;
const START = 560;
const FINISH_IN_PANEL = 1850;

const TILES: ReadonlyArray<string> = [
  desk,
  cameras,
  hall,
  backstage,
  parking,
  street,
  highway,
  suburb,
  centre,
  palace,
];

function stopOf(zone: number): number {
  const left = zone * (PANEL - OVERLAP);
  if (zone <= 0) {
    return START;
  }
  return left + (zone >= ZONES.length - 1 ? FINISH_IN_PANEL : PANEL / 2);
}

/**
 * Where the chair stands on the drawn road.
 *
 * @param route - Stretches from the host's desk, from `routeAt`.
 * @returns Distance from the left edge of the road, in road units.
 */
export function roadX(route: number): number {
  const zone = Math.min(ZONES.length - 1, Math.max(0, Math.floor(route)));
  const here = stopOf(zone);
  return here + (stopOf(zone + 1) - here) * Math.min(1, Math.max(0, route - zone));
}

/**
 * The road from the host's desk to the palace as one strip of pictures; the camera keeps the chair
 * in the middle of the stage and stops at both ends of the strip.
 *
 * @param props - Place of the chair and the duration of the flight to it.
 * @returns The strip.
 */
export function Road(props: Readonly<{ route: number; duration: number }>): ReactElement {
  return (
    <div
      className="krl-road"
      style={cssVars({
        "--krl-at": roadX(props.route) / ROAD_HEIGHT,
        "--krl-end": (TILE_WIDTH * TILES.length) / ROAD_HEIGHT,
        "--krl-ms": `${String(props.duration)}ms`,
      })}
    >
      {TILES.map((url) => (
        <img
          key={url}
          className="krl-tile"
          src={url}
          alt=""
          width={TILE_WIDTH}
          height={ROAD_HEIGHT}
          decoding="async"
          draggable={false}
        />
      ))}
    </div>
  );
}
