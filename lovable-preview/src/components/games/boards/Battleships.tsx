import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { KeyboardEvent, ReactElement, ReactNode } from "react";

import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import {
  cycleCell,
  fleetDaySchema,
  fleetStateSchema,
  fleetTray,
  fleetView,
} from "@/lib/games/battleships";
import type { CellKind, FleetDay, FleetState } from "@/lib/games/battleships";
import { gameDayQuery } from "@/lib/games/day-data";
import { cellKey } from "@/lib/games/train-tracks";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";

import { ClueNumber } from "./ClueNumber";

const GAME = hubGame("battleships");
const EMPTY: FleetState = { done: false, ship: [], water: [] };
const KIND_WORDS: Record<CellKind, string> = {
  empty: "не отмечено",
  ship: "корабль",
  water: "вода",
};
const MAX_HISTORY = 200;
const RULES = [
  "На поле спрятан флот. Корабли прямые и не касаются друг друга, даже углами.",
  "Числа сверху и справа показывают, сколько клеток с кораблями в столбце и в строке.",
  "Нажатие на клетку меняет отметку по кругу: корабль, вода, пусто.",
  "Когда в строке или столбце найдены все корабли, остальные клетки сами заполняются водой.",
  "Под полем — состав флота: корабль отмечается, когда он со всех сторон окружён водой.",
  "С клавиатуры: стрелки переходят по клеткам, пробел или Enter меняют отметку.",
];

function step(key: string): readonly [number, number] | null {
  switch (key) {
    case "ArrowDown": {
      return [1, 0];
    }
    case "ArrowUp": {
      return [-1, 0];
    }
    case "ArrowLeft": {
      return [0, -1];
    }
    case "ArrowRight": {
      return [0, 1];
    }
    default: {
      return null;
    }
  }
}

function Board(props: {
  day: FleetDay;
  state: FleetState;
  onCycle: (key: string) => void;
}): ReactElement {
  const { day, state, onCycle } = props;
  const grid = useRef<HTMLDivElement>(null);
  const view = fleetView(day, state);

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    const move = step(event.key);
    if (move !== null) {
      event.preventDefault();
      grid.current
        ?.querySelector<HTMLElement>(
          `[data-row="${String(row + move[0])}"][data-col="${String(col + move[1])}"]`,
        )
        ?.focus();
    }
  };

  return (
    <div className="kr-board" style={cssVars({ "--kr-cols": String(day.cols) })}>
      {day.colClues.map((clue, col) => (
        <ClueNumber
          // Columns never reorder.
          key={`col-${String(col)}`}
          have={view.counts.cols[col] ?? 0}
          need={clue}
          label={`Столбец ${String(col + 1)}`}
        />
      ))}
      <span />
      <div
        ref={grid}
        className="kr-board__grid"
        role="group"
        aria-label={`Поле ${String(day.rows)} на ${String(day.cols)}`}
      >
        {Array.from({ length: day.rows * day.cols }, (_, index) => {
          const row = Math.floor(index / day.cols);
          const col = index % day.cols;
          const id = cellKey(row, col);
          const kind = view.kinds.get(id) ?? "empty";
          const given = view.locked.has(id);
          return (
            <button
              key={id}
              type="button"
              className={cx("kr-cell", `kr-cell--${kind}`, given && "kr-cell--given")}
              data-row={row}
              data-col={col}
              aria-label={`Строка ${String(row + 1)}, столбец ${String(col + 1)}: ${KIND_WORDS[kind]}${given ? ", дано" : ""}`}
              aria-disabled={given || state.done}
              onClick={() => {
                if (!given && !state.done) {
                  onCycle(id);
                }
              }}
              onKeyDown={(event) => {
                key(event, row, col);
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {kind === "ship" ? (
                  <rect className="kr-ship" x="14" y="14" width="72" height="72" rx="18" />
                ) : null}
                {kind === "water" ? (
                  <path className="kr-water" d="M22 50q7-12 14 0t14 0 14 0 14 0" />
                ) : null}
              </svg>
            </button>
          );
        })}
      </div>
      <div className="kr-board__rows">
        {day.rowClues.map((clue, row) => (
          <ClueNumber
            // Rows never reorder.
            key={`row-${String(row)}`}
            have={view.counts.rows[row] ?? 0}
            need={clue}
            label={`Строка ${String(row + 1)}`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Battleships of the day: find the fleet from the numbers beside the rows and columns.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Battleships(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, fleetStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("battleships", store.day ?? 0, fleetDaySchema),
    enabled: store.day !== null,
  });
  const [history, setHistory] = useState<Array<FleetState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const state = store.state ?? EMPTY;

  let body: ReactNode = (
    <p className="pb-body" role="status">
      День не загрузился.
    </p>
  );
  if (day !== undefined && store.day !== null) {
    const tray = fleetTray(day, fleetView(day, state).found);
    const size = `${String(day.rows)}×${String(day.cols)}`;
    body = (
      <>
        {state.done ? (
          <p className="pb-status pb-status--lg pb-status--ok">
            <span className="pb-status__dot" aria-hidden="true" />
            ⚓ Решено
          </p>
        ) : (
          <p className="pb-body">
            Числа — сколько клеток с кораблями в столбце и строке.
          </p>
        )}
        <Board
          day={day}
          state={state}
          onCycle={(key) => {
            const next = cycleCell(state, day, key);
            setHistory([...history, state].slice(-MAX_HISTORY));
            store.save(next, next.done ? "✓" : undefined);
            if (next.done) {
              setAnnouncement("Решено");
              mascotReact("battleships", "win");
            }
          }}
        />
        <section className="kr-answer" aria-labelledby="fleet-title">
          <h2 id="fleet-title" className="pb-caption pb-muted">
            Флот
          </h2>
          <ul className="kr-fleet">
            {tray.map((ship, index) => (
              <li
                // The fleet is a fixed list; equal ships differ only by position.
                key={`${String(ship.size)}-${String(index)}`}
                className={cx("kr-fleet__ship", ship.done && "kr-fleet__ship--done")}
              >
                <span aria-hidden="true">
                  {"■".repeat(ship.size)}
                  {ship.done ? " ✓" : ""}
                </span>
                <span className="sr-only">
                  Корабль из {ship.size} клеток: {ship.done ? "найден" : "не найден"}
                </span>
              </li>
            ))}
          </ul>
        </section>
        {state.done ? (
          <>
            <ShareButton
              text={`${GAME.name} #${String(store.day)}\n🚢✅ ${size}\n${LIVE_SITE}${GAME.path}`}
              label="Поделиться"
              copied="Скопировано!"
              manual="Скопируйте результат вручную:"
              onAnnounce={setAnnouncement}
            />
            <p className="pb-body">
              <Link className="kr-link" to="/">
                Сыграть в другие игры дня
              </Link>
            </p>
          </>
        ) : (
          <div className="kr-row">
            <Button
              variant="ghost"
              disabled={history.length === 0}
              onClick={() => {
                const previous = history.at(-1);
                if (previous !== undefined) {
                  setHistory(history.slice(0, -1));
                  store.save(previous);
                }
              }}
            >
              Отменить
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setHistory([...history, state].slice(-MAX_HISTORY));
                store.save(EMPTY);
              }}
            >
              Сбросить
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <GameShell
      game={GAME}
      day={store.day}
      ready={store.ready && (day !== undefined || query.isError)}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      onReset={() => {
        setHistory([]);
        store.reset();
      }}
      rules={
        <ol className="kr-rules pb-body">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={state.done ? "end" : "play"}
      announcement={announcement}
      overlay={state.done ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
