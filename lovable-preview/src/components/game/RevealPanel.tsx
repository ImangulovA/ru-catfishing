import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { Reaction } from "@/design-system/reading-room/Reaction";
import { decodeReveal, wikiUrl } from "@/lib/game/answer";
import type { Puzzle } from "@/lib/game/day";
import type { Result } from "@/lib/game/player";

import { AnswerAbout } from "./AnswerAbout";
import { AnswerImage } from "./AnswerImage";
import { Categories } from "./Categories";
import { Progress } from "./Progress";

const STATUS: Record<Result, string> = {
  half: "Засчитано ½ балла",
  lose: "Мимо · рыбка сорвалась",
  skip: "Пропущено · рыбка уплыла",
  win: "Верно · кот доволен",
};

/**
 * Says an answer's outcome in words.
 *
 * @param result - Outcome of the puzzle.
 * @returns Russian status line.
 */
export function revealStatus(result: Result): string {
  return STATUS[result];
}

export interface RevealPanelProps {
  /** The answered article. */
  puzzle: Puzzle;
  /** Index of the article. */
  index: number;
  /** Outcome of each puzzle. */
  results: ReadonlyArray<Result | null>;
  /** Outcome of this article. */
  result: Result;
  /** Turns a miss into ½ point. */
  onClaim: () => void;
  /** Takes back an accepted answer. */
  onUnclaim: () => void;
}

/**
 * The answer screen for one article.
 *
 * @param props - Panel props.
 * @returns The panel.
 */
export function RevealPanel(props: RevealPanelProps): ReactElement {
  const { puzzle, index, results, result, onClaim, onUnclaim } = props;
  const title = decodeReveal(puzzle.reveal);
  return (
    <>
      <Progress results={results} current={index} />
      <Reaction good={result === "win" || result === "half"} label={STATUS[result]} />
      <div className="kr-answer">
        <p className="pb-caption pb-muted">Правильный ответ</p>
        <h2 className="pb-question">{title}</h2>
        <AnswerAbout key={`about-${title}`} title={title} />
        <AnswerImage key={title} title={title} />
        <p className="pb-body">
          <a className="kr-link" href={wikiUrl(title)} target="_blank" rel="noopener noreferrer">
            Открыть в Википедии<span className="sr-only"> (в новой вкладке)</span>
            <span aria-hidden="true"> ↗</span>
          </a>
        </p>
      </div>
      <section className="kr-answer" aria-label="Категории этой статьи">
        <h3 className="kr-cats__title">По этим категориям нужно было угадать</h3>
        <Categories items={puzzle.categories} />
      </section>
      {result === "lose" ? (
        <Button variant="secondary" className="kr-wrap" onClick={onClaim}>
          Мой ответ верный, просто другими словами — ½ балла
        </Button>
      ) : null}
      {result === "win" ? (
        <Button variant="secondary" className="kr-wrap" onClick={onUnclaim}>
          Не это имелось в виду — снять балл
        </Button>
      ) : null}
    </>
  );
}
