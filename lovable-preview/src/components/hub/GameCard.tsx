import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { daysWord } from "@/components/game/SignInPrompt";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { formatPoints, isFinished, isStarted, pointsOf, recordOf } from "@/lib/game/player";
import type { Player, Stats } from "@/lib/game/player";
import { entryOf, streakOf } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";
import { LIVE_SITE } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";

const WEEK = 7;
const SHORT_DATE = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });

interface StripDay {
  /** Day index. */
  index: number;
  /** Date in words. */
  date: string;
  /** not played, started or finished. */
  state: "todo" | "progress" | "done";
  /** Score of a finished day. */
  detail: string;
}

function lastWeek(
  game: Readonly<HubGame>,
  player: Readonly<Player>,
  progress: Readonly<Progress>,
  today: number,
): Array<StripDay> {
  return Array.from({ length: WEEK }, (_, offset) => {
    const index = today - (WEEK - 1) + offset;
    if (!game.local) {
      const entry = entryOf(progress, game.id, index);
      const date = SHORT_DATE.format(dateSince(game.anchor, index));
      if (entry === null) {
        return { date, detail: "", index, state: "todo" };
      }
      return { date, detail: entry.summary, index, state: entry.finished ? "done" : "progress" };
    }
    const record = game.local ? recordOf(player, index) : null;
    const date = SHORT_DATE.format(dateSince(game.anchor, index));
    if (record !== null && isFinished(record)) {
      const detail = `${formatPoints(pointsOf(record.results))}/${String(record.results.length)}`;
      return { date, detail, index, state: "done" };
    }
    return { date, detail: "", index, state: isStarted(record) ? "progress" : "todo" };
  });
}

const STATE_WORDS = { done: "сыграно", progress: "начато", todo: "не сыграно" };

export interface GameCardProps {
  /** The game. */
  game: HubGame;
  /** Player state. */
  player: Player;
  /** Progress in the other games. */
  progress: Progress;
  /** The player's Которыб numbers. */
  stats: Stats;
  /** Current time in ms since epoch. */
  now: number;
}

/**
 * One game on the hub, painted in the game's pastel: status of today, the last seven days, streak and links.
 *
 * @param props - The game and the player's progress.
 * @returns The card.
 */
export function GameCard(props: GameCardProps): ReactElement {
  const { game, player, progress, stats, now } = props;
  const today = dayIndexSince(game.anchor, now);
  const week = lastWeek(game, player, progress, today);
  const current = week.at(-1);
  const state = current?.state ?? "todo";
  let status = "Сегодня ещё не сыграно";
  if (state === "done") {
    status = `Сыграно · ${current?.detail ?? ""}`;
  } else if (state === "progress") {
    status = "Начато";
  }
  const streak = game.local ? stats.streak : streakOf(progress, game.id, today);
  const played = game.local
    ? Object.values(player.days).filter((record) => isStarted(record)).length
    : Object.keys(progress.days[game.id] ?? {}).length;
  const playLabel = state === "todo" ? "Играть" : "Продолжить";
  const titleId = `game-${game.id}`;

  return (
    <li className="kr-gamecard pb-grain" style={cssVars({ "--pb-game": game.color })}>
      <div className="kr-gamecard__head">
        <div className="kr-answer">
          <h2 id={titleId} className="kr-card__title">
            {game.name}
            {game.isNew ? <span className="kr-badge kr-gamecard__new">Новая</span> : null}
          </h2>
          <p className="pb-body">{game.tagline}</p>
        </div>
        <img
          className="pb-illustration pb-illustration--sm pb-illustration--none"
          src={game.illustration}
          alt=""
          height={64}
          loading="lazy"
        />
      </div>
      <p className="pb-body">
        <span className={cx("kr-badge", state === "done" && "kr-badge--win")}>{status}</span>
      </p>
      <ol className="kr-strip" aria-label="Последние семь дней">
        {week.map((day) => (
          <li
            key={day.index}
            className={cx(
              "kr-strip__cell",
              `kr-strip__cell--${day.state}`,
              day.index === today && "kr-strip__cell--today",
            )}
          >
            <span aria-hidden="true">{day.state === "done" ? "✓" : ""}</span>
            <span className="sr-only">
              {day.date}: {STATE_WORDS[day.state]}
              {day.detail === "" ? "" : `, ${day.detail}`}
            </span>
          </li>
        ))}
      </ol>
      <p className="pb-body">
        Серия: <strong>{streak}</strong> {daysWord(streak)} · сыграно дней:{" "}
        <strong>{played}</strong>
      </p>
      <div className="kr-row">
        {game.route === null ? (
          <>
            <a
              className="pb-btn pb-btn--secondary kr-solid kr-bubbles"
              href={`${LIVE_SITE}${game.path}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={titleId}
            >
              {playLabel}
              <span className="sr-only"> (в новой вкладке)</span>
            </a>
            <a
              className="pb-btn pb-btn--ghost"
              href={`${LIVE_SITE}${game.path}${game.archive}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={titleId}
            >
              Архив
              <span className="sr-only"> (в новой вкладке)</span>
            </a>
          </>
        ) : (
          <>
            <Link
              className="pb-btn pb-btn--secondary kr-solid kr-bubbles"
              to={game.route}
              aria-describedby={titleId}
            >
              {playLabel}
            </Link>
            {game.local ? (
              <Link
                className="pb-btn pb-btn--ghost"
                to="/kotoryb/archive"
                aria-describedby={titleId}
              >
                Архив
              </Link>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}
