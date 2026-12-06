import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";
import { usePlayer } from "@/hooks/use-player";
import { currentDay, dateSince, FIRST_DAY, formatDay, KOTORYB_ANCHOR } from "@/lib/game/calendar";
import {
  computeStats,
  formatPoints,
  isFinished,
  isStarted,
  pointsOf,
  recordOf,
} from "@/lib/game/player";
import type { Player } from "@/lib/game/player";

import { PageLoading, PageScreen } from "./PageScreen";
import { StatsGrid } from "./StatsGrid";

const WEEK = 7;
const LAST_MONTH = 11;
const WEEKDAYS = [
  { full: "понедельник", short: "Пн" },
  { full: "вторник", short: "Вт" },
  { full: "среда", short: "Ср" },
  { full: "четверг", short: "Чт" },
  { full: "пятница", short: "Пт" },
  { full: "суббота", short: "Сб" },
  { full: "воскресенье", short: "Вс" },
];
const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

interface Cell {
  /** Day of the month. */
  date: number;
  /** Game day on that date, or null when the game has no day there. */
  dayIndex: number | null;
}

interface Month {
  /** Heading such as «Декабрь 2026». */
  label: string;
  /** Weeks, Monday first; null pads the first and last week. */
  weeks: Array<Array<Cell | null>>;
}

function buildMonth(year: number, month: number, byDate: ReadonlyMap<string, number>): Month {
  const offset = (new Date(year, month, 1).getDay() + WEEK - 1) % WEEK;
  const length = new Date(year, month + 1, 0).getDate();
  const cells: Array<Cell | null> = Array.from({ length: offset }, () => null);
  for (let date = 1; date <= length; date += 1) {
    cells.push({
      date,
      dayIndex: byDate.get(`${String(year)}-${String(month)}-${String(date)}`) ?? null,
    });
  }
  while (cells.length % WEEK !== 0) {
    cells.push(null);
  }
  const weeks: Array<Array<Cell | null>> = [];
  for (let start = 0; start < cells.length; start += WEEK) {
    weeks.push(cells.slice(start, start + WEEK));
  }
  return { label: `${MONTHS[month] ?? ""} ${String(year)}`, weeks };
}

function buildMonths(today: number): Array<Month> {
  const byDate = new Map<string, number>();
  for (let index = FIRST_DAY; index <= today; index += 1) {
    const date = dateSince(KOTORYB_ANCHOR, index);
    byDate.set(
      `${String(date.getFullYear())}-${String(date.getMonth())}-${String(date.getDate())}`,
      index,
    );
  }
  const first = dateSince(KOTORYB_ANCHOR, FIRST_DAY);
  const last = dateSince(KOTORYB_ANCHOR, today);
  const months: Array<Month> = [];
  let year = first.getFullYear();
  let month = first.getMonth();
  while (year < last.getFullYear() || (year === last.getFullYear() && month <= last.getMonth())) {
    months.push(buildMonth(year, month, byDate));
    month += 1;
    if (month > LAST_MONTH) {
      month = 0;
      year += 1;
    }
  }
  return months;
}

function DayCell(props: { cell: Cell; player: Player; today: number }): ReactElement {
  const { cell, player, today } = props;
  if (cell.dayIndex === null) {
    return (
      <td className="kr-cal__cell">
        <span className="kr-cal__off">{cell.date}</span>
      </td>
    );
  }
  const record = recordOf(player, cell.dayIndex);
  const finished = isFinished(record);
  const started = isStarted(record);
  const isToday = cell.dayIndex === today;
  let mark = "";
  let state = "ещё не сыграно";
  if (record !== null && finished) {
    mark = formatPoints(pointsOf(record.results));
    state = `сыграно, ${mark} из ${String(record.results.length)}`;
  } else if (started) {
    mark = "…";
    state = "начато";
  }
  const label = `${formatDay(cell.dayIndex)}, день ${String(cell.dayIndex)}${isToday ? ", сегодня" : ""}: ${state}`;
  return (
    <td className="kr-cal__cell">
      <Link
        className={cx(
          "kr-cal__day",
          finished && "kr-cal__day--done",
          isToday && "kr-cal__day--today",
        )}
        to="/kotoryb"
        search={isToday ? {} : { day: cell.dayIndex }}
        aria-label={label}
        aria-current={isToday ? "date" : undefined}
      >
        <span className="kr-cal__date">{cell.date}</span>
        <span className="kr-cal__mark" aria-hidden="true">
          {mark}
        </span>
      </Link>
    </td>
  );
}

/**
 * The archive: every day of the game as a calendar, with the player's scores.
 *
 * @returns The archive page.
 */
export function ArchivePage(): ReactElement {
  const store = usePlayer();
  const { player, now } = store;
  if (player === null || now === null) {
    return (
      <PageScreen title="Архив" store={store}>
        <PageLoading />
      </PageScreen>
    );
  }
  const today = currentDay(now);
  const stats = computeStats(player, today);
  return (
    <PageScreen title="Архив" store={store}>
      <p className="pb-body kr-lead">
        Каждый день — десять новых статей. Выберите день, чтобы сыграть его.
      </p>
      {stats.finished > 0 ? <StatsGrid stats={stats} /> : null}
      <ul className="kr-legend pb-body" aria-label="Обозначения">
        <li>
          <span className="kr-legend__swatch kr-legend__swatch--today" aria-hidden="true" /> сегодня
        </li>
        <li>
          <span className="kr-legend__swatch kr-legend__swatch--done" aria-hidden="true" /> сыграно,
          с баллами
        </li>
        <li>
          <span className="kr-legend__swatch" aria-hidden="true" /> ещё не сыграно
        </li>
      </ul>
      <div className="kr-months">
        {buildMonths(today)
          .toReversed()
          .map((month) => (
            <table key={month.label} className="kr-cal">
              <caption className="kr-card__title">{month.label}</caption>
              <thead>
                <tr>
                  {WEEKDAYS.map((weekday) => (
                    <th key={weekday.short} scope="col" className="pb-caption pb-muted">
                      <abbr title={weekday.full}>{weekday.short}</abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {month.weeks.map((week, row) => (
                  <tr key={row}>
                    {week.map((cell, column) =>
                      cell === null ? (
                        <td key={column} className="kr-cal__cell" />
                      ) : (
                        <DayCell key={column} cell={cell} player={player} today={today} />
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
    </PageScreen>
  );
}
