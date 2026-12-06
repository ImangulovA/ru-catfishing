import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { Reaction } from "@/design-system/reading-room/Reaction";
import { decodeReveal, wikiUrl } from "@/lib/game/answer";
import { articleShares, dayTable } from "@/lib/game/community";
import type { Day } from "@/lib/game/day";
import { formatPoints, GREAT_SCORE, pointsOf } from "@/lib/game/player";
import type { DayRecord, Stats } from "@/lib/game/player";
import { shareText } from "@/lib/game/share";

import { resultLabel } from "./Progress";
import { SignInPrompt } from "./SignInPrompt";
import { StatsGrid } from "./StatsGrid";

const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;
const MIDNIGHT_HOUR = 24;

function untilMidnight(now: number): string {
  const midnight = new Date(now);
  midnight.setHours(MIDNIGHT_HOUR, 0, 0, 0);
  const minutes = Math.max(0, Math.ceil((midnight.getTime() - now) / MS_PER_MINUTE));
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return hours > 0 ? `${String(hours)} ч ${String(rest)} мин` : `${String(rest)} мин`;
}

export interface EndPanelProps {
  /** The finished day. */
  day: Day;
  /** Index of the finished day. */
  dayIndex: number;
  /** Whether it is today's day rather than one from the archive. */
  isToday: boolean;
  /** What the player did on the day. */
  record: DayRecord;
  /** Name of the signed-in player, or null when signed out. */
  userName: string | null;
  /** The player's numbers. */
  stats: Stats;
  /** Days played, when the sign-in invitation should show; otherwise null. */
  promptDays: number | null;
  /** Current time in ms since epoch. */
  now: number;
  /** Opens sign-in. */
  onSignIn: () => void;
  /** Hides the invitation for a week. */
  onLater: () => void;
  /** Reports something to announce to screen readers. */
  onAnnounce: (text: string) => void;
}

/**
 * Results of the day.
 *
 * @param props - Panel props.
 * @returns The panel.
 */
export function EndPanel(props: EndPanelProps): ReactElement {
  const {
    day,
    dayIndex,
    isToday,
    record,
    userName,
    stats,
    promptDays,
    now,
    onSignIn,
    onLater,
    onAnnounce,
  } = props;
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);
  const points = pointsOf(record.results);
  const total = record.results.length;
  const text = shareText(dayIndex, record);
  const table = dayTable(dayIndex, {
    anonymous: userName === null,
    archive: !record.live,
    name: userName ?? "Вы",
    results: record.results,
  });
  const place = table.find((row) => row.me)?.place ?? null;
  const shares = articleShares(dayIndex);

  const share = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onAnnounce("Результат скопирован");
    } catch {
      setFallback(true);
    }
  };

  return (
    <>
      <Reaction
        good={points >= GREAT_SCORE}
        label={points >= GREAT_SCORE ? "Отличный улов!" : "День сыгран"}
      />
      <div className="kr-answer">
        <h2 className="pb-question">
          {formatPoints(points)} из {total}
        </h2>
        {place === null ? null : (
          <p className="pb-body">
            Вы на {place}-м месте из {table.length}.{" "}
            <Link
              className="kr-link"
              to="/kotoryb/results"
              search={isToday ? {} : { day: dayIndex }}
            >
              Таблица дня
            </Link>
          </p>
        )}
        {isToday ? (
          <p className="pb-body pb-muted">Новая игра через {untilMidnight(now)}.</p>
        ) : (
          <p className="pb-body">
            <Link className="kr-link" to="/kotoryb">
              К сегодняшней игре
            </Link>
          </p>
        )}
      </div>
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          onClick={() => {
            void share();
          }}
        >
          {copied ? "Скопировано" : "Поделиться результатом"}
        </Button>
      </div>
      {fallback ? (
        <div className="kr-field">
          <label className="pb-caption" htmlFor="share-text">
            Скопируйте результат вручную
          </label>
          <textarea
            id="share-text"
            className="kr-input kr-input--area"
            readOnly
            rows={4}
            value={text}
          />
        </div>
      ) : null}
      {promptDays === null ? null : (
        <SignInPrompt days={promptDays} onSignIn={onSignIn} onLater={onLater} />
      )}
      <section className="kr-answer" aria-labelledby="stats-title">
        <h3 id="stats-title" className="pb-caption pb-muted">
          Ваша статистика
        </h3>
        <StatsGrid stats={stats} />
        <p className="pb-body kr-links">
          <Link className="kr-link" to="/kotoryb/stats">
            Вся статистика
          </Link>
          <Link className="kr-link" to="/kotoryb/archive">
            Архив и календарь
          </Link>
        </p>
      </section>
      <section className="kr-answer" aria-labelledby="next-title">
        <h3 id="next-title" className="pb-caption pb-muted">
          Что дальше?
        </h3>
        <p className="pb-body">
          <Link className="kr-link" to="/">
            Сыграть в другие игры дня
          </Link>
        </p>
      </section>
      <section className="kr-answer" aria-labelledby="answers-title">
        <h3 id="answers-title" className="pb-caption pb-muted">
          Ответы дня
        </h3>
        <ol className="kr-results">
          {day.puzzles.map((puzzle, index) => {
            const title = decodeReveal(puzzle.reveal);
            const result = record.results[index] ?? null;
            const guess = record.guesses[index] ?? "";
            const others = shares[index];
            return (
              <li key={puzzle.reveal} className="kr-result">
                <span className={`kr-badge kr-badge--${result ?? "skip"}`}>
                  {resultLabel(result)}
                </span>
                <a
                  className="kr-link"
                  href={wikiUrl(title)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {title}
                  <span className="sr-only"> (Википедия, в новой вкладке)</span>
                </a>
                {result !== "win" && guess !== "" ? (
                  <span className="pb-body pb-muted">Ваш ответ: «{guess}»</span>
                ) : null}
                {others === undefined ? null : (
                  <span className="kr-share">
                    <span className="kr-share__bar" aria-hidden="true">
                      <span
                        className="kr-share__win"
                        style={cssVars({ "--kr-share": `${String(others.win)}%` })}
                      />
                      <span
                        className="kr-share__half"
                        style={cssVars({ "--kr-share": `${String(others.half)}%` })}
                      />
                    </span>
                    <span className="pb-body pb-muted">
                      {others.win}% угадали
                      {others.half > 0 ? ` · ещё ${String(others.half)}% получили ½` : ""} ·
                      игроков: {others.players}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
