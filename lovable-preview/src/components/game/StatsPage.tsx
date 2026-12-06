import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { usePlayer } from "@/hooks/use-player";
import { currentDay, formatDay } from "@/lib/game/calendar";
import { dayAverage, shareAbove } from "@/lib/game/community";
import { computeStats, formatPoints } from "@/lib/game/player";
import type { DayScore, Stats } from "@/lib/game/player";

import { PageLoading, PageScreen } from "./PageScreen";
import { daysWord } from "./SignInPrompt";

const PERCENT = 100;
const MIN_BAR = 6;
const TOP_DAYS = 5;

function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * PERCENT);
}

function one(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

function Figure(props: { value: string; label: string }): ReactElement {
  return (
    <div className="kr-stat">
      <dt className="pb-caption pb-muted">{props.label}</dt>
      <dd>{props.value}</dd>
    </div>
  );
}

function DayCard(props: { title: string; day: DayScore }): ReactElement {
  const { title, day } = props;
  return (
    <Link className="kr-daycard" to="/kotoryb" search={{ day: day.index }}>
      <span className="pb-caption pb-muted">{title}</span>
      <span className="kr-daycard__value">
        {formatPoints(day.points)} из {day.size}
      </span>
      <span className="pb-body">
        День {day.index} · {formatDay(day.index)}
      </span>
    </Link>
  );
}

function Answers({ stats }: { stats: Stats }): ReactElement {
  const parts = [
    { count: stats.wins, id: "win", label: "угадано" },
    { count: stats.halves, id: "half", label: "½ балла" },
    { count: stats.misses, id: "miss", label: "мимо" },
  ];
  return (
    <section className="kr-answer" aria-labelledby="answers-title">
      <h2 id="answers-title" className="kr-card__title">
        Ответы: {stats.answers}
      </h2>
      <div className="kr-bar" aria-hidden="true">
        {parts.map((part) =>
          part.count === 0 ? null : (
            <span
              key={part.id}
              className={`kr-bar__seg kr-bar__seg--${part.id}`}
              style={cssVars({ "--kr-share": String(part.count) })}
            />
          ),
        )}
      </div>
      <ul className="kr-barkey pb-body">
        {parts.map((part) => (
          <li key={part.id}>
            <span className={`kr-barkey__dot kr-bar__seg--${part.id}`} aria-hidden="true" />
            {part.label}: <strong>{part.count}</strong> ({percent(part.count, stats.answers)}%)
          </li>
        ))}
      </ul>
    </section>
  );
}

function Community({ stats }: { stats: Stats }): ReactElement {
  const compared = stats.days.map((day) => ({
    ...day,
    above: shareAbove(day.index, day.points),
    average: dayAverage(day.index),
  }));
  const overall = compared.reduce((sum, day) => sum + day.average, 0) / compared.length;
  const beaten = compared
    .toSorted((first, second) => first.above - second.above)
    .slice(0, TOP_DAYS);
  const easy = compared
    .toSorted((first, second) => second.average - first.average)
    .slice(0, TOP_DAYS);
  const hard = compared
    .toSorted((first, second) => first.average - second.average)
    .slice(0, TOP_DAYS);
  return (
    <section className="kr-card" aria-labelledby="community-title">
      <h2 id="community-title" className="kr-card__title">
        Среди всех игроков
      </h2>
      <p className="pb-body">
        Средний результат всех игроков в ваши дни: <strong>{one(overall)}</strong>. Ваш:{" "}
        <strong>{one(stats.average)}</strong>.
      </p>
      <h3 className="pb-caption pb-muted">Дни, где вы обошли больше всего игроков</h3>
      <ul className="kr-rows">
        {beaten.map((day) => (
          <li key={day.index}>
            <Link className="kr-rowlink" to="/kotoryb" search={{ day: day.index }}>
              <span>{formatDay(day.index)}</span>
              <span>
                лучше {PERCENT - Math.round(day.above * PERCENT)}% игроков ·{" "}
                {formatPoints(day.points)} при среднем {one(day.average)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="kr-columns">
        <div className="kr-answer">
          <h3 className="pb-caption pb-muted">Самые лёгкие дни</h3>
          <ul className="kr-rows">
            {easy.map((day) => (
              <li key={day.index}>
                <Link className="kr-rowlink" to="/kotoryb" search={{ day: day.index }}>
                  <span>{formatDay(day.index)}</span>
                  <strong>{one(day.average)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="kr-answer">
          <h3 className="pb-caption pb-muted">Самые сложные дни</h3>
          <ul className="kr-rows">
            {hard.map((day) => (
              <li key={day.index}>
                <Link className="kr-rowlink" to="/kotoryb" search={{ day: day.index }}>
                  <span>{formatDay(day.index)}</span>
                  <strong>{one(day.average)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="kr-demo pb-body">
        Это визуализация: результаты других игроков — демонстрационные.
      </p>
    </section>
  );
}

/**
 * The player's full statistics: headline numbers, answers, best and worst day, every day and a comparison.
 *
 * @returns The statistics page.
 */
export function StatsPage(): ReactElement {
  const store = usePlayer();
  const { player, now } = store;
  if (player === null || now === null) {
    return (
      <PageScreen title="Статистика" store={store}>
        <PageLoading />
      </PageScreen>
    );
  }
  const stats = computeStats(player, currentDay(now));
  if (stats.finished === 0) {
    return (
      <PageScreen title="Статистика" store={store}>
        <p className="pb-body kr-lead">
          Вы ещё не закончили ни одного дня. Сыграйте — и здесь появятся цифры.
        </p>
      </PageScreen>
    );
  }
  return (
    <PageScreen title="Статистика" store={store}>
      <p className="pb-body pb-muted">
        {player.user === null
          ? "Пока хранится только в этом браузере."
          : "Сохраняется в вашем аккаунте."}
      </p>
      <dl className="kr-stats kr-stats--wide">
        <Figure value={String(stats.finished)} label={`${daysWord(stats.finished)} сыграно`} />
        <Figure value={String(stats.streak)} label="серия" />
        <Figure value={String(stats.maxStreak)} label="лучшая серия" />
        <Figure value={one(stats.average)} label="в среднем" />
        <Figure value={formatPoints(stats.best)} label="рекорд" />
      </dl>
      <ul className="kr-minis pb-body">
        <li>
          <strong>{stats.onDate}</strong> в свой день · <strong>{stats.later}</strong> позже, из
          архива
        </li>
        <li>
          <strong>{one(stats.average7)}</strong> в среднем за последние 7
        </li>
        <li>
          <strong>{stats.perfect}</strong> идеальных: все десять статей
        </li>
      </ul>
      <Answers stats={stats} />
      {stats.bestDay === null || stats.worstDay === null ? null : (
        <div className="kr-columns">
          <DayCard title="Лучший день" day={stats.bestDay} />
          <DayCard title="Худший день" day={stats.worstDay} />
        </div>
      )}
      <section className="kr-answer" aria-labelledby="days-title">
        <h2 id="days-title" className="kr-card__title">
          По дням
        </h2>
        <ol className="kr-spark">
          {stats.days.map((day) => (
            <li
              key={day.index}
              className="kr-spark__bar"
              style={cssVars({
                "--kr-share": `${String(Math.max(MIN_BAR, percent(day.points, day.size)))}%`,
              })}
            >
              <span className="sr-only">
                День {day.index}, {formatDay(day.index)}: {formatPoints(day.points)} из {day.size}
              </span>
            </li>
          ))}
        </ol>
        <p className="pb-body pb-muted">
          Каждый столбик — один сыгранный день, от первого к последнему.
        </p>
      </section>
      <Community stats={stats} />
    </PageScreen>
  );
}
