import { useRef } from "react";
import type { KeyboardEvent, ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";

export interface LetterBoxesProps {
  /** Letters of the word; empty string for an empty box. */
  letters: ReadonlyArray<string>;
  /** Positions that cannot be edited. */
  locked: ReadonlyArray<number>;
  /** Whether every box is frozen, as on a finished day. */
  disabled: boolean;
  /** Whether the whole word is confirmed right. */
  correct: boolean;
  /** Tells whether a typed character belongs to the game's alphabet. */
  accepts: (letter: string) => boolean;
  /** Accessible name of a box. */
  label: (index: number) => string;
  /** Called with the position and the new upper-case letter (empty to clear). */
  onType: (index: number, letter: string) => void;
  /** Called when Enter is pressed in a box. */
  onEnter?: () => void;
}

/**
 * A word typed one letter per box; the boxes shrink together so a long word still fits a phone.
 *
 * @param props - Word, locks and handlers.
 * @returns The row of boxes.
 */
export function LetterBoxes(props: LetterBoxesProps): ReactElement {
  const { letters, locked, disabled, correct, accepts, label, onType, onEnter } = props;
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const editable = (index: number): boolean => !disabled && !locked.includes(index);

  const focusFrom = (start: number, step: number): void => {
    for (let index = start; index >= 0 && index < letters.length; index += step) {
      if (editable(index)) {
        boxes.current[index]?.focus();
        return;
      }
    }
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>, index: number): void => {
    if (event.key === "Backspace" && (letters[index] ?? "") === "") {
      event.preventDefault();
      for (let previous = index - 1; previous >= 0; previous -= 1) {
        if (editable(previous)) {
          onType(previous, "");
          boxes.current[previous]?.focus();
          return;
        }
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusFrom(index - 1, -1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusFrom(index + 1, 1);
    } else if (event.key === "Enter" && onEnter !== undefined) {
      event.preventDefault();
      onEnter();
    }
  };

  return (
    <div className="kr-boxes" style={cssVars({ "--kr-boxes": String(letters.length) })}>
      {letters.map((letter, index) => (
        <input
          key={label(index)}
          ref={(node) => {
            boxes.current[index] = node;
          }}
          className={cx(
            "pb-tile kr-box",
            correct && "pb-tile--correct",
            !correct && letter !== "" && "pb-tile--filled",
            locked.includes(index) && "kr-box--locked",
          )}
          value={letter}
          readOnly={!editable(index)}
          aria-label={label(index)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={2}
          onChange={(event) => {
            const typed = event.target.value.toUpperCase().slice(-1);
            if (typed === "") {
              onType(index, "");
            } else if (accepts(typed)) {
              onType(index, typed);
              focusFrom(index + 1, 1);
            }
          }}
          onKeyDown={(event) => {
            onKey(event, index);
          }}
          onFocus={(event) => {
            event.target.select();
          }}
        />
      ))}
    </div>
  );
}
