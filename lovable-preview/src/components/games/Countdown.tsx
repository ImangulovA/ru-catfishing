import { useEffect, useState } from "react";
import type { ReactElement } from "react";

const SECOND = 1000;
const MINUTE = 60;
const PAD = 2;

/**
 * Formats a duration as HH:MM:SS.
 *
 * @param ms - Duration in milliseconds.
 * @returns The clock text.
 */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / SECOND));
  const parts = [
    Math.floor(total / (MINUTE * MINUTE)),
    Math.floor(total / MINUTE) % MINUTE,
    total % MINUTE,
  ];
  return parts.map((part) => String(part).padStart(PAD, "0")).join(":");
}

function untilMidnight(now: number): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now;
}

/**
 * Time left until the next day's game, as HH:MM:SS.
 *
 * @param props - The words before the clock.
 * @returns The line.
 */
export function Countdown(props: { label: string }): ReactElement {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = (): void => {
      setLeft(untilMidnight(Date.now()));
    };
    tick();
    const timer = window.setInterval(tick, SECOND);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return (
    <p className="pb-body pb-muted">
      {props.label} <span className="kr-clock">{left === null ? "--:--:--" : clock(left)}</span>
    </p>
  );
}
