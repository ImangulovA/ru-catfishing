import { useState } from "react";
import type { SubmitEvent, ReactElement } from "react";

import type { Puzzle } from "@/lib/game/day";
import type { Result } from "@/lib/game/player";

import { Categories } from "./Categories";
import { Progress } from "./Progress";

/** Id that ties the bottom «Угадать» button to the answer form. */
export const GUESS_FORM_ID = "guess-form";

export interface PuzzlePanelProps {
  /** The article to guess. */
  puzzle: Puzzle;
  /** Index of the article. */
  index: number;
  /** Outcome of each puzzle. */
  results: ReadonlyArray<Result | null>;
  /** Called with a non-empty guess. */
  onGuess: (guess: string) => void;
}

/**
 * One article to guess: categories and the answer field.
 *
 * @param props - Panel props.
 * @returns The panel.
 */
export function PuzzlePanel(props: PuzzlePanelProps): ReactElement {
  const { puzzle, index, results, onGuess } = props;
  const [guess, setGuess] = useState("");
  const [empty, setEmpty] = useState(false);

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (guess.trim() === "") {
      setEmpty(true);
      return;
    }
    onGuess(guess);
  };

  return (
    <>
      <Progress results={results} current={index} />
      <h2 className="pb-question">К каким категориям относится статья?</h2>
      <Categories items={puzzle.categories} />
      <form id={GUESS_FORM_ID} className="kr-field" onSubmit={submit} noValidate>
        <label className="pb-caption" htmlFor="guess">
          Название статьи
        </label>
        <input
          id="guess"
          className="kr-input"
          type="text"
          value={guess}
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          aria-invalid={empty}
          aria-describedby={empty ? "guess-error guess-hint" : "guess-hint"}
          onChange={(event) => {
            setGuess(event.target.value);
            setEmpty(false);
          }}
        />
        {empty ? (
          <p id="guess-error" className="kr-error" role="alert">
            Введите название статьи или нажмите «Пропустить».
          </p>
        ) : null}
        <p id="guess-hint" className="pb-body pb-muted">
          Одна попытка. Регистр, порядок слов и мелкие опечатки не важны.
        </p>
      </form>
    </>
  );
}
