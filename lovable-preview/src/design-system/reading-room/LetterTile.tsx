import type { ButtonHTMLAttributes, ReactElement } from "react";

import { cx } from "./cx";

export type LetterTileState = "empty" | "filled" | "active" | "correct" | "used";

export interface LetterTileProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Letter on the tile; empty for an empty tile. */
  letter: string;
  /** m = main rows and the letter bank; s = short answers. */
  size?: "m" | "s";
  /** Look of the tile; by default filled when it has a letter. */
  state?: LetterTileState;
  /** Accessible name; by default the letter. */
  label: string;
}

/**
 * Letter tile of every word game, as a button.
 *
 * @param props - Tile props.
 * @returns The tile.
 */
export function LetterTile(props: LetterTileProps): ReactElement {
  const { letter, size = "m", state, label, className, type = "button", ...rest } = props;
  const look = state ?? (letter === "" ? "empty" : "filled");
  return (
    <button
      type={type}
      className={cx("pb-tile", `pb-tile--${size}`, `pb-tile--${look}`, className)}
      aria-label={label}
      {...rest}
    >
      {letter}
    </button>
  );
}
