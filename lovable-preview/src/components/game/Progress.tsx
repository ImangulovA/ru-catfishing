import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";
import type { Result } from "@/lib/game/player";

const LABELS: Record<Result, string> = {
  half: "½ балла",
  lose: "мимо",
  skip: "пропущено",
  win: "угадано",
};

/**
 * Names an outcome in words.
 *
 * @param result - Outcome of a puzzle, or null while unanswered.
 * @returns Russian label.
 */
export function resultLabel(result: Result | null): string {
  return result === null ? "ещё не сыграно" : LABELS[result];
}

export interface ProgressProps {
  /** Outcome of each puzzle. */
  results: ReadonlyArray<Result | null>;
  /** Index of the puzzle on screen. */
  current: number;
}

/**
 * Progress through the day: a caption in words plus one mark per article.
 *
 * @param props - Progress props.
 * @returns The progress block.
 */
export function Progress(props: ProgressProps): ReactElement {
  const { results, current } = props;
  return (
    <div className="kr-progress">
      <p className="pb-caption pb-muted">
        Статья {current + 1} из {results.length}
      </p>
      <ol className="kr-dots" aria-label="Ход игры">
        {results.map((result, index) => (
          <li
            key={index}
            className={cx(
              "kr-dot",
              result !== null && `kr-dot--${result}`,
              index === current && "kr-dot--current",
            )}
            aria-current={index === current ? "step" : undefined}
          >
            <span className="sr-only">
              Статья {index + 1}:{" "}
              {index === current && result === null ? "сейчас" : resultLabel(result)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
