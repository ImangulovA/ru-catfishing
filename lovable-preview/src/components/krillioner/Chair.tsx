import type { ReactElement } from "react";

import hold from "@/assets/krillioner/shrimp-hold.webp";
import joy from "@/assets/krillioner/shrimp-joy.webp";
import meh from "@/assets/krillioner/shrimp-meh.webp";
import shock from "@/assets/krillioner/shrimp-shock.webp";
import think from "@/assets/krillioner/shrimp-think.webp";
import type { Pose } from "@/lib/games/krillioner";

/** Picture of each pose of the shrimp; all share one seat. */
export const SHRIMP: Readonly<Record<Pose, string>> = {
  hold: hold,
  joy: joy,
  meh: meh,
  shock: shock,
  think: think,
};

const POSES: ReadonlyArray<Pose> = ["think", "joy", "meh", "shock", "hold"];
const WHEELS = [
  { x: 70, y: 532 },
  { x: 135, y: 546 },
  { x: 200, y: 550 },
  { x: 265, y: 546 },
  { x: 330, y: 532 },
];
const RAYS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

export interface ChairProps {
  /** Pose of the shrimp. */
  pose: Pose;
  /** Wheels: still, rolling, or spinning in place with smoke. */
  wheels: "still" | "roll" | "spin";
  /** Whether speed lines surround the chair. */
  fast: boolean;
}

/**
 * The studio chair on castors with the shrimp in it, on the 400 × 560 canvas of the art brief:
 * castors stand on the bottom edge, at the centre.
 *
 * @param props - Chair props.
 * @returns The chair as an SVG group.
 */
export function Chair(props: Readonly<ChairProps>): ReactElement {
  const { pose, wheels, fast } = props;
  return (
    <g className="krl-chair__art" data-wheels={wheels}>
      <g className="krl-speed" data-on={fast}>
        {RAYS.map((angle) => (
          <line
            key={angle}
            x1="200"
            y1="-10"
            x2="200"
            y2="-110"
            transform={`rotate(${String(angle)} 200 300)`}
          />
        ))}
      </g>
      <g className="krl-smoke">
        <circle cx="90" cy="530" r="26" />
        <circle cx="200" cy="545" r="30" />
        <circle cx="310" cy="530" r="26" />
      </g>
      <rect className="krl-pad" x="112" y="196" width="176" height="124" rx="26" />
      <rect className="krl-metal" x="188" y="332" width="24" height="176" />
      <ellipse className="krl-ring" cx="200" cy="432" rx="74" ry="16" />
      <g id="wheels">
        {WHEELS.map(({ x, y }) => (
          <g key={x}>
            <line className="krl-leg" x1="200" y1="504" x2={x} y2={y - 14} />
            <g className="krl-wheel">
              <circle cx={x} cy={y} r="13" />
              <line x1={x - 13} y1={y} x2={x + 13} y2={y} />
            </g>
          </g>
        ))}
      </g>
      <rect className="krl-pad" x="96" y="306" width="208" height="34" rx="17" />
      {POSES.map((name) => (
        <image
          key={name}
          className="krl-shrimp"
          data-on={name === pose}
          href={SHRIMP[name]}
          x="18"
          y="34"
          width="384"
          height="366"
        />
      ))}
      <rect className="krl-pad" x="78" y="262" width="34" height="62" rx="12" />
      <rect className="krl-pad" x="288" y="262" width="34" height="62" rx="12" />
    </g>
  );
}
