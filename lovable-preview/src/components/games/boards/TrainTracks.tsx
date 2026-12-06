import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode } from "react";

import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import { gameDayQuery } from "@/lib/games/day-data";
import {
  cellKey,
  cellSides,
  edgeKey,
  lockedEdges,
  newTrackState,
  setEmptyMark,
  setRail,
  trackCounts,
  trackDaySchema,
  trackStateSchema,
} from "@/lib/games/train-tracks";
import type { Side, TrackDay, TrackState } from "@/lib/games/train-tracks";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";

import { ClueNumber } from "./ClueNumber";
import { RailPiece } from "./Rail";

const GAME = hubGame("train-tracks");
function arrowSide(key: string): Side | null {
  switch (key) {
    case "ArrowDown": {
      return "S";
    }
    case "ArrowLeft": {
      return "W";
    }
    case "ArrowRight": {
      return "E";
    }
    case "ArrowUp": {
      return "N";
    }
    default: {
      return null;
    }
  }
}
const SIDE_WORDS: Record<Side, string> = { E: "вправо", N: "вверх", S: "вниз", W: "влево" };
const MAX_HISTORY = 200;
const RULES = [
  "Соедините два входа на краю поля одной непрерывной железной дорогой.",
  "Числа сверху и справа показывают, сколько клеток с рельсами в столбце и в строке.",
  "Дорога не разветвляется и не пересекает сама себя.",
  "Мышью или пальцем: ведите от клетки к соседней, чтобы проложить рельсы; повторное движение стирает.",
  "С клавиатуры: стрелки переходят по клеткам, Shift и стрелка прокладывают или стирают рельсы, клавиша X ставит отметку «пусто».",
];

interface Stroke {
  /** Cell the pointer was last over. */
  last: readonly [number, number];
  /** Whether the stroke lays (true) or erases (false); null until the first move. */
  add: boolean | null;
  /** Whether the stroke marks cells empty instead of laying rails. */
  empty: boolean;
}

function cellAt(x: number, y: number): [number, number] | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-row]") ?? null;
  if (element === null) {
    return null;
  }
  return [Number(element.dataset["row"]), Number(element.dataset["col"])];
}

function sideBetween(from: readonly [number, number], to: readonly [number, number]): Side | null {
  const [dr, dc] = [to[0] - from[0], to[1] - from[1]];
  if (Math.abs(dr) + Math.abs(dc) !== 1) {
    return null;
  }
  if (dr !== 0) {
    return dr > 0 ? "S" : "N";
  }
  return dc > 0 ? "E" : "W";
}

function cellLabel(
  day: TrackDay,
  edges: ReadonlySet<string>,
  blocked: boolean,
  row: number,
  col: number,
): string {
  const { sides } = cellSides(day, edges, row, col);
  let content = "пусто";
  if (blocked) {
    content = "отмечено пустым";
  } else if (sides.length > 0) {
    content = `рельсы ${sides.map((side) => SIDE_WORDS[side]).join(" и ")}`;
  }
  return `Строка ${String(row + 1)}, столбец ${String(col + 1)}: ${content}`;
}

interface BoardProps {
  day: TrackDay;
  state: TrackState;
  emptyTool: boolean;
  onChange: (change: (current: TrackState) => TrackState, snapshot: boolean) => void;
}

function Board(props: BoardProps): ReactElement {
  const { day, state, emptyTool, onChange } = props;
  const stroke = useRef<Stroke | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const edges = new Set(state.edges);
  const locked = lockedEdges(day);
  const counts = trackCounts(day, edges);

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    const cell = cellAt(event.clientX, event.clientY);
    if (cell === null || state.done) {
      return;
    }
    const empty = emptyTool || event.button === 2;
    const add = empty ? !state.blocked.includes(cellKey(cell[0], cell[1])) : null;
    stroke.current = { add, empty, last: cell };
    if (empty && add !== null) {
      onChange((current) => setEmptyMark(current, day, cell, add), true);
    }
  };

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const active = stroke.current;
    const cell = cellAt(event.clientX, event.clientY);
    if (
      active === null ||
      cell === null ||
      (cell[0] === active.last[0] && cell[1] === active.last[1])
    ) {
      return;
    }
    const from = active.last;
    if (active.empty) {
      const add = active.add ?? true;
      onChange((current) => setEmptyMark(current, day, cell, add), false);
      stroke.current = { ...active, last: cell };
      return;
    }
    const side = sideBetween(from, cell);
    if (side === null) {
      stroke.current = { ...active, last: cell };
      return;
    }
    const add = active.add ?? !edges.has(edgeKey(from[0], from[1], side));
    onChange(
      (current) => setRail(current, day, [from[0], from[1], side], add),
      active.add === null,
    );
    stroke.current = { add, empty: false, last: cell };
  };

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    const side = arrowSide(event.key);
    if (side !== null) {
      event.preventDefault();
      const target = grid.current?.querySelector<HTMLElement>(
        `[data-row="${String(row + (side === "S" ? 1 : 0) - (side === "N" ? 1 : 0))}"][data-col="${String(col + (side === "E" ? 1 : 0) - (side === "W" ? 1 : 0))}"]`,
      );
      if (target === null || target === undefined) {
        return;
      }
      if (event.shiftKey && !state.done) {
        const add = !edges.has(edgeKey(row, col, side));
        onChange((current) => setRail(current, day, [row, col, side], add), true);
      }
      target.focus();
    } else if (event.key.toLowerCase() === "x" || event.key.toLowerCase() === "ч") {
      event.preventDefault();
      const add = !state.blocked.includes(cellKey(row, col));
      onChange((current) => setEmptyMark(current, day, [row, col], add), true);
    }
  };

  return (
    <div className="kr-board" style={cssVars({ "--kr-cols": String(day.cols) })}>
      {day.colClues.map((clue, col) => (
        <ClueNumber
          // Columns never reorder.
          key={`col-${String(col)}`}
          have={counts.cols[col] ?? 0}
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
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => {
          stroke.current = null;
        }}
        onPointerCancel={() => {
          stroke.current = null;
        }}
        onContextMenu={(event) => {
          event.preventDefault();
        }}
      >
        {Array.from({ length: day.rows * day.cols }, (_, index) => {
          const row = Math.floor(index / day.cols);
          const col = index % day.cols;
          const { sides, stubs } = cellSides(day, edges, row, col);
          const blocked = state.blocked.includes(cellKey(row, col));
          const fork = sides.length > 2;
          return (
            <button
              key={cellKey(row, col)}
              type="button"
              className="kr-cell"
              data-row={row}
              data-col={col}
              aria-label={cellLabel(day, edges, blocked, row, col)}
              onKeyDown={(event) => {
                key(event, row, col);
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {blocked ? <path className="kr-cell__cross" d="M32 32L68 68M68 32L32 68" /> : null}
                {stubs.length > 0 || sides.some((side) => locked.has(edgeKey(row, col, side))) ? (
                  <RailPiece sides={sides} given fork={fork} />
                ) : (
                  <RailPiece sides={sides} given={false} fork={fork} />
                )}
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
            have={counts.rows[row] ?? 0}
            need={clue}
            label={`Строка ${String(row + 1)}`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Train Tracks of the day: one railway from entrance to exit, drawn by dragging or from the keyboard.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function TrainTracks(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, trackStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("train-tracks", store.day ?? 0, trackDaySchema),
    enabled: store.day !== null,
  });
  const [emptyTool, setEmptyTool] = useState(false);
  const [history, setHistory] = useState<Array<TrackState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const state = day === undefined ? null : (store.state ?? newTrackState(day));
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

  const change = (update: (current: TrackState) => TrackState, snapshot: boolean): void => {
    const current = latest.current;
    if (current === null) {
      return;
    }
    const next = update(current);
    if (next === current) {
      return;
    }
    if (snapshot) {
      setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    }
    latest.current = next;
    store.save(next, next.done ? "✓" : undefined);
    if (next.done) {
      setAnnouncement("🚂 Решено.");
      mascotReact("train-tracks", "win");
    }
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      День не загрузился.
    </p>
  );
  if (day !== undefined && state !== null && store.day !== null) {
    const size = `${String(day.rows)}×${String(day.cols)}`;
    body = (
      <>
        {state.done ? (
          <p className="pb-status pb-status--lg pb-status--ok">
            <span className="pb-status__dot" aria-hidden="true" />
            Решено! Дорога построена
          </p>
        ) : (
          <p className="pb-body">
            Одна дорога между двумя входами. Числа — сколько клеток с рельсами в столбце и строке.
          </p>
        )}
        <Board day={day} state={state} emptyTool={emptyTool} onChange={change} />
        {state.done ? (
          <>
            <ShareButton
              text={`${GAME.name} #${String(store.day)}\n🚂✅ ${size}\n${LIVE_SITE}${GAME.path}`}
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
          <div className="kr-row" role="group" aria-label="Инструменты">
            <Button
              variant="secondary"
              aria-pressed={!emptyTool}
              className={cx(!emptyTool && "kr-solid")}
              onClick={() => {
                setEmptyTool(false);
              }}
            >
              Рельсы
            </Button>
            <Button
              variant="secondary"
              aria-pressed={emptyTool}
              className={cx(emptyTool && "kr-solid")}
              onClick={() => {
                setEmptyTool(true);
              }}
            >
              Пусто
            </Button>
            <Button
              variant="ghost"
              disabled={history.length === 0}
              onClick={() => {
                const previous = history.at(-1);
                if (previous !== undefined) {
                  setHistory(history.slice(0, -1));
                  latest.current = previous;
                  store.save(previous);
                }
              }}
            >
              Отменить
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                change(() => newTrackState(day), true);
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
        latest.current = null;
        store.reset();
      }}
      rules={
        <ol className="kr-rules pb-body">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={state?.done === true ? "end" : "play"}
      announcement={announcement}
      overlay={state?.done === true ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
