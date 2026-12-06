import type { ReactElement } from "react";

import { formatPoints } from "@/lib/game/player";
import type { Stats } from "@/lib/game/player";

import { daysWord } from "./SignInPrompt";

/**
 * The player's numbers: streak, finished days, average and best score.
 *
 * @param props - Stats to show.
 * @returns Definition list of numbers.
 */
export function StatsGrid(props: { stats: Stats }): ReactElement {
  const { stats } = props;
  const average = formatPoints(Math.round(stats.average * 2) / 2);
  return (
    <dl className="kr-stats">
      <div className="kr-stat">
        <dt className="pb-caption pb-muted">Серия</dt>
        <dd>
          {stats.streak} <span className="kr-stat__unit">{daysWord(stats.streak)}</span>
        </dd>
      </div>
      <div className="kr-stat">
        <dt className="pb-caption pb-muted">Сыграно</dt>
        <dd>
          {stats.finished} <span className="kr-stat__unit">{daysWord(stats.finished)}</span>
        </dd>
      </div>
      <div className="kr-stat">
        <dt className="pb-caption pb-muted">В среднем</dt>
        <dd>{average}</dd>
      </div>
      <div className="kr-stat">
        <dt className="pb-caption pb-muted">Рекорд</dt>
        <dd>{formatPoints(stats.best)}</dd>
      </div>
    </dl>
  );
}
