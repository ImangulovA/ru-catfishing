import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cx } from "@/design-system/reading-room/cx";
import { usePlayer } from "@/hooks/use-player";
import { currentDay, FIRST_DAY, formatDay, resolveDay } from "@/lib/game/calendar";
import { dayTable } from "@/lib/game/community";
import type { TableRow } from "@/lib/game/community";
import { formatPoints, isFinished, recordOf } from "@/lib/game/player";

import { PageLoading, PageScreen } from "./PageScreen";

const PAGE = 15;

type Filter = "all" | "friends" | "users" | "anon";

const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: "Все" },
  { id: "friends", label: "Друзья" },
  { id: "users", label: "Вошедшие" },
  { id: "anon", label: "Анонимы" },
];

function matches(row: Readonly<TableRow>, filter: Filter): boolean {
  if (filter === "friends") {
    return row.friend;
  }
  if (filter === "users") {
    return !row.anonymous;
  }
  return filter === "all" || row.anonymous;
}

function Row({ row }: { row: TableRow }): ReactElement {
  return (
    <tr className={cx(row.me && "kr-table__me")}>
      <td className="kr-table__num">{row.place}</td>
      <th scope="row" className="kr-table__name">
        {row.name}
        {row.me ? <span className="kr-badge kr-badge--win">Вы</span> : null}
        {row.archive ? <span className="kr-badge">из архива</span> : null}
      </th>
      <td className="kr-table__num">{formatPoints(row.points)}</td>
      <td className="kr-table__catch">{row.catch}</td>
    </tr>
  );
}

function DayLink(props: {
  day: number | null;
  today: number;
  label: string;
  children: string;
}): ReactElement {
  const { day, today, label, children } = props;
  if (day === null) {
    return (
      <Button variant="icon" aria-label={label} disabled>
        <span aria-hidden="true">{children}</span>
      </Button>
    );
  }
  return (
    <Link
      className="pb-btn pb-btn--icon"
      to="/kotoryb/results"
      search={day === today ? {} : { day }}
      aria-label={label}
    >
      <span aria-hidden="true">{children}</span>
    </Link>
  );
}

/**
 * The table of the day: every player's points and catch, with filters and a day switcher.
 *
 * @param props - The day asked for in the address, if any; today's day otherwise.
 * @returns The table page.
 */
export function ResultsPage(props: { requestedDay: number | undefined }): ReactElement {
  const store = usePlayer();
  const { player, now } = store;
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  if (player === null || now === null) {
    return (
      <PageScreen title="Таблица дня" store={store}>
        <PageLoading />
      </PageScreen>
    );
  }
  const today = currentDay(now);
  const day = resolveDay(props.requestedDay, now);
  const record = recordOf(player, day);
  const finished = record !== null && isFinished(record);
  const locked = day === today && !finished;
  const signedIn = player.user !== null;
  const rows = dayTable(
    day,
    finished
      ? {
          anonymous: !signedIn,
          archive: !record.live,
          name: player.user?.name ?? "Вы",
          results: record.results,
        }
      : null,
  );
  const active = filter === "friends" && !signedIn ? "all" : filter;
  const filtered = rows.filter((row) => matches(row, active));
  const page = filtered.slice(0, shown);
  const mine = filtered.find((row) => row.me);
  const filters = signedIn ? FILTERS : FILTERS.filter((item) => item.id !== "friends");

  return (
    <PageScreen title="Таблица дня" store={store}>
      <div className="kr-daynav">
        <DayLink day={day > FIRST_DAY ? day - 1 : null} today={today} label="Предыдущий день">
          ←
        </DayLink>
        <p className="kr-card__title" aria-live="polite">
          День {day} · {formatDay(day)}
        </p>
        <DayLink day={day < today ? day + 1 : null} today={today} label="Следующий день">
          →
        </DayLink>
      </div>
      {locked ? (
        <div className="kr-card">
          <p className="pb-body">Таблица сегодняшнего выпуска откроется, когда вы его доиграете.</p>
          <div className="kr-row">
            <Link className="pb-btn pb-btn--secondary kr-solid" to="/kotoryb">
              Играть
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="pb-body">
            <Link className="kr-link" to="/kotoryb" search={day === today ? {} : { day }}>
              {finished ? "Открыть этот день" : "Играть этот день"}
            </Link>
          </p>
          <div className="pb-chip-group" role="group" aria-label="Кого показывать">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pb-chip kr-chip-filter"
                aria-pressed={active === item.id}
                onClick={() => {
                  setFilter(item.id);
                  setShown(PAGE);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="pb-body pb-muted" role="status">
            Игроков: {rows.length}
            {active === "all" ? "" : ` · показано: ${String(filtered.length)}`}
          </p>
          {filtered.length === 0 ? (
            <p className="pb-body">Здесь пока пусто.</p>
          ) : (
            <div className="kr-tablewrap" role="region" aria-label="Таблица дня" tabIndex={0}>
              <table className="kr-table">
                <caption className="sr-only">
                  Результаты игроков за день {day}: место, игрок, баллы и улов по статьям
                </caption>
                <thead>
                  <tr className="pb-caption pb-muted">
                    <th scope="col" className="kr-table__num">
                      Место
                    </th>
                    <th scope="col">Игрок</th>
                    <th scope="col" className="kr-table__num">
                      Баллы
                    </th>
                    <th scope="col">Улов</th>
                  </tr>
                </thead>
                <tbody>
                  {page.map((row) => (
                    <Row key={row.id} row={row} />
                  ))}
                  {mine !== undefined && !page.includes(mine) ? <Row row={mine} /> : null}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > shown ? (
            <div className="kr-row">
              <Button
                variant="secondary"
                className="kr-solid"
                onClick={() => {
                  setShown(shown + PAGE);
                }}
              >
                Показать ещё
              </Button>
            </div>
          ) : null}
          <p className="kr-demo pb-body">
            Это визуализация: другие игроки в таблице — демонстрационные. «Улов»: 🐱 угадано, 😼 ½
            балла, 🐠 мимо.
          </p>
        </>
      )}
    </PageScreen>
  );
}
