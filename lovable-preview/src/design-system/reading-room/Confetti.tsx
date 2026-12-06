import type { ReactElement } from "react";

import { cssVars } from "./css-vars";
import { cx } from "./cx";

const COUNT = 64;
const COLORS = 6;
const DELAY_STEPS = 10;
const DELAY_MS = 35;
const PEAK_BASE = 6;
const PEAK_RANGE = 34;
const PEAK_STEP = 29;
const SPIN_BASE = 240;
const SPIN_STEP = 60;
const REACH_BASE = 35;
const REACH_RANGE = 45;
const REACH_STEP = 31;
const END = 35;

const PIECES = Array.from({ length: COUNT }, (_, index) => {
  const left = index % 2 === 0;
  return {
    delay: (index % DELAY_STEPS) * DELAY_MS,
    left,
    peak: -(PEAK_BASE + ((index * PEAK_STEP) % PEAK_RANGE)),
    reach: (left ? 1 : -1) * (REACH_BASE + ((index * REACH_STEP) % REACH_RANGE)),
    spin: (left ? 1 : -1) * (SPIN_BASE + (index % COLORS) * SPIN_STEP),
  };
});

export interface ConfettiProps {
  /** How many pieces fly; all of them by default. */
  pieces?: number;
}

/**
 * One-shot confetti from two cannons at the sides of the screen, never from below;
 * decorative, and removed for people who prefer reduced motion.
 *
 * @param props - Confetti props.
 * @returns The confetti layer.
 */
export function Confetti(props: ConfettiProps): ReactElement {
  const { pieces = COUNT } = props;
  return (
    <div className="pb-confetti pb-confetti--cannons kr-confetti-sides" aria-hidden="true">
      {PIECES.slice(0, pieces).map((piece, index) => (
        <span
          key={piece.delay + index * COUNT}
          className={cx(
            "pb-confetti__piece",
            `pb-confetti__piece--${String(index % COLORS)}`,
            piece.left ? "pb-confetti__piece--left" : "pb-confetti__piece--right",
          )}
          style={cssVars({
            "--pb-confetti-delay": `${String(piece.delay)}ms`,
            "--pb-confetti-end": END,
            "--pb-confetti-peak": piece.peak,
            "--pb-confetti-spin": `${String(piece.spin)}deg`,
            "--pb-confetti-x": piece.reach,
          })}
        />
      ))}
    </div>
  );
}
