import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";

export interface ClueNumberProps {
  /** How many cells of the line are filled. */
  have: number;
  /** How many the puzzle asks for. */
  need: number;
  /** Name of the line, such as «Строка 2». */
  label: string;
}

/**
 * The number beside a row or column: colour shows whether the line is complete or overfilled, as in the original; screen readers hear it in words.
 *
 * @param props - Counts and the name of the line.
 * @returns The number.
 */
export function ClueNumber(props: ClueNumberProps): ReactElement {
  const { have, need, label } = props;
  let state = "";
  if (have === need) {
    state = ", готово";
  } else if (have > need) {
    state = ", лишние клетки";
  }
  return (
    <span className={cx("kr-clue", have === need && "kr-clue--ok", have > need && "kr-clue--over")}>
      <span aria-hidden="true">{need}</span>
      <span className="sr-only">
        {label}: нужно {need}, сейчас {have}
        {state}
      </span>
    </span>
  );
}
