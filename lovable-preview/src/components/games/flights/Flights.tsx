import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type { ReactElement, ReactNode, SubmitEvent } from "react";

import { AnswerImage } from "@/components/game/AnswerImage";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import {
  flightsDataSchema,
  flightsStateSchema,
  isOver,
  lettersRu,
  matchExact,
  MAX_FLIGHTS,
  MAX_HINTS,
  distanceKm,
  nextHint,
  pattern,
  replay,
  suggest,
} from "@/lib/games/flights";
import type { City, Flight, FlightEvent, FlightsState } from "@/lib/games/flights";
import { dateSince } from "@/lib/game/calendar";
import { drawRouteImage, flightsWord } from "@/lib/games/route-image";
import type { RoutePalette } from "@/lib/games/route-image";
import { flightSquares } from "@/lib/games/share-rows";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";

import { WorldMap, worldSchema } from "./WorldMap";
import type { World } from "./WorldMap";

const GAME = hubGame("kuda-letim");
const FOLDER = "/games/kuda-letim";
const DOTS = 150;
const ROWS = 40;
const RULES = [
  "Загадан один город. Старт — в другом; перелёты из города в город ведут к загаданному.",
  "Город выбирается в поиске или точкой на карте, перелёт — кнопкой «Лететь».",
  "После каждого перелёта приходит подсказка о названии: первая или последняя буква, длина, совпавшие буквы.",
  "Если о названии сказать нечего, подсказка говорит, где искать: севернее, южнее, восточнее или западнее.",
  `Перелётов не больше ${String(MAX_FLIGHTS)}. Дважды в один город лететь нельзя.`,
  `Есть ${String(MAX_HINTS)} бесплатные подсказки: длина названия, следующая буква или направление.`,
];
const HINT_NAMES = {
  direction: "направление",
  length: "длина названия",
  letter: "следующая буква",
};
const EMPTY: FlightsState = { events: [], gaveUp: false };

interface Loaded {
  cities: Array<City>;
  days: Record<string, { mystery: number; start: number }>;
  world: World;
}

async function load(): Promise<Loaded> {
  const [data, world] = await Promise.all([
    fetch(`${FOLDER}/data.json`),
    fetch(`${FOLDER}/world.json`),
  ]);
  if (!data.ok || !world.ok) {
    throw new Error("Города или карта не загрузились");
  }
  const parsed = flightsDataSchema.parse(await data.json());
  return {
    cities: parsed.cities.map((city, idx) => ({ ...city, idx })),
    days: parsed.days,
    world: worldSchema.parse(await world.json()),
  };
}

function Known(props: { game: Flight }): ReactElement {
  const { k } = props.game;
  const template = pattern(k);
  let length = "длина неизвестна";
  if (k.length !== null) {
    length = lettersRu(k.length);
  } else if (k.minLen > 1 && k.maxLen !== null) {
    length = `от ${String(k.minLen)} до ${lettersRu(k.maxLen)}`;
  } else if (k.minLen > 1) {
    length = `не меньше, чем ${lettersRu(k.minLen)}`;
  } else if (k.maxLen !== null) {
    length = `не больше, чем ${lettersRu(k.maxLen)}`;
  }
  const ends = [
    k.first === null ? null : `начинается на ${k.first}`,
    k.last === null ? null : `заканчивается на ${k.last}`,
  ].filter((part) => part !== null);
  return (
    <div className="kr-card kr-flight__known">
      <p className="pb-caption pb-muted">Что известно о городе</p>
      {template === null ? null : (
        <p
          className="kr-flight__pattern"
          aria-label={`Шаблон названия: ${template.replaceAll("_", "пусто")}`}
        >
          {template}
        </p>
      )}
      <p className="pb-body">{[length, ...(template === null ? ends : [])].join(" · ")}</p>
    </div>
  );
}

function Feed(props: { game: Flight }): ReactElement | null {
  const items = props.game.feed.toReversed();
  if (items.length === 0) {
    return null;
  }
  return (
    <ol className="kr-stack" aria-label="Подсказки, сначала новые" reversed>
      {items.map((item) => (
        <li key={`${item.kind}-${String(item.n)}`} className="kr-card kr-flight__item">
          <span className="pb-caption pb-muted">
            {item.city === null
              ? `Подсказка ${String(item.n)}`
              : `Перелёт ${String(item.n)} · ${item.city.name}, ${item.city.country} · ${item.leg.toLocaleString("ru-RU")} км`}
          </span>
          {item.texts.map((text) => (
            <span key={text} className="pb-body">
              <strong>{text}</strong>
            </span>
          ))}
        </li>
      ))}
    </ol>
  );
}

function Search(props: {
  cities: ReadonlyArray<City>;
  game: Flight;
  pending: City | null;
  onPick: (city: City | null) => void;
  onFly: (city: City) => void;
  onMessage: (text: string) => void;
}): ReactElement {
  const { cities, game, pending, onPick, onFly, onMessage } = props;
  const [query, setQuery] = useState("");
  const found = useMemo(() => suggest(query, cities), [query, cities]);
  const visited = (city: City): boolean => game.visited.some((each) => each.idx === city.idx);

  const choose = (city: City): void => {
    if (visited(city)) {
      onMessage(
        city.idx === game.current.idx ? "Текущий город" : `${city.name} — уже посещён`,
      );
    } else {
      setQuery("");
      onFly(city);
    }
  };

  return (
    <form
      className="kr-form"
      onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        const city =
          pending ?? matchExact(query, cities) ?? (found.length === 1 ? (found[0] ?? null) : null);
        if (city === null) {
          onMessage(query.trim() === "" ? "Нет названия города" : "Нет такого города в списке");
        } else {
          choose(city);
        }
      }}
    >
      <label className="pb-caption" htmlFor="flight-city">
        Куда летим?
      </label>
      <div className="kr-answer-row">
        <input
          id="flight-city"
          className="kr-input"
          value={pending === null ? query : pending.name}
          placeholder="Название города"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="flight-count"
          onChange={(event) => {
            onPick(null);
            setQuery(event.target.value);
          }}
        />
        <Button type="submit" variant="primary">
          Лететь
        </Button>
      </div>
      <p id="flight-count" className="sr-only" role="status">
        {found.length > 0 && pending === null ? `Найдено городов: ${String(found.length)}` : ""}
      </p>
      {found.length > 0 && pending === null ? (
        <ul className="kr-flight__rows" aria-label="Найденные города">
          {found.slice(0, ROWS).map((city) => (
            <li key={city.idx}>
              <button
                type="button"
                className={cx("pb-chip kr-option", visited(city) && "kr-flight__row--been")}
                onClick={() => {
                  choose(city);
                }}
              >
                {city.name}, {city.country} ({lettersRu(city.keys[0]?.k.length ?? 0)})
                {visited(city) ? " — посещён" : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

function token(style: CSSStyleDeclaration, name: string): string {
  return style.getPropertyValue(name).trim();
}

function paletteOf(node: Element): RoutePalette {
  const style = getComputedStyle(node);
  return {
    accent: token(style, "--pb-accent"),
    bad: token(style, "--pb-bad"),
    land: token(style, "--pb-surface"),
    muted: token(style, "--pb-muted"),
    ok: token(style, "--pb-ok"),
    paper: token(style, "--pb-paper"),
    sea: token(style, "--pb-game-kuda-letim"),
    text: token(style, "--pb-text"),
  };
}

async function sendPicture(file: File): Promise<string> {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  if (phone && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "";
    } catch {
      /* Sharing was closed or refused: copy or download instead. */
    }
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ [file.type]: file })]);
    return "Картинка скопирована";
  } catch {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
    return "Картинка скачана";
  }
}

function Result(props: {
  game: Flight;
  day: number;
  gaveUp: boolean;
  world: World;
  onAnnounce: (text: string) => void;
}): ReactElement {
  const { game, day, gaveUp, world, onAnnounce } = props;
  const [pictureNote, setPictureNote] = useState("");
  const km = game.km.toLocaleString("ru-RU");
  let headline = "Перелёты кончились";
  if (game.won) {
    headline = "✈️ Город найден";
  } else if (gaveUp) {
    headline = "Город не найден";
  }
  const dists = game.visited.slice(1).map((city) => Math.round(distanceKm(city, game.mystery)));
  const verdict = game.won ? `${String(game.flights)} ${flightsWord(game.flights)}` : "не найден";
  const hints = game.hints > 0 ? `, подсказок ${String(game.hints)}` : "";
  const address = `${LIVE_SITE}${GAME.path}`;

  const announce = async (file: File): Promise<void> => {
    const note = await sendPicture(file);
    setPictureNote(note);
    onAnnounce(note);
  };

  const picture = (root: Element): void => {
    const date = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(
      dateSince(GAME.anchor, day),
    );
    const canvas = drawRouteImage(
      {
        address: address.replace("https://", ""),
        dists,
        hints: game.hints,
        km: game.km,
        stops: game.visited,
        subtitle: `#${String(day)} · ${date}`,
      },
      world,
      paletteOf(root),
    );
    canvas?.toBlob((blob) => {
      if (blob !== null) {
        const file = new File([blob], `kuda-letim-${String(day)}.png`, { type: "image/png" });
        void announce(file);
      }
    }, "image/png");
  };

  return (
    <>
      <p className={cx("pb-status pb-status--lg", game.won ? "pb-status--ok" : "pb-status--bad")}>
        <span className="pb-status__dot" aria-hidden="true" />
        {headline}
      </p>
      <div className="kr-answer">
        <h2 className="pb-question">
          {game.mystery.name}, {game.mystery.country}
        </h2>
        <p className="pb-body">
          {game.flights} / {MAX_FLIGHTS} · {km} км{hints}
        </p>
        <AnswerImage title={game.mystery.name} />
      </div>
      <ShareButton
        text={`${address} #${String(day)} -- ${verdict}, ${km} км${hints}\n${flightSquares(dists, game.won)}`}
        label="Поделиться"
        copied="Скопировано!"
        manual="Скопируйте результат вручную:"
        onAnnounce={onAnnounce}
      />
      {game.won ? (
        <div className="kr-row">
          <Button
            variant="ghost"
            onClick={(event) => {
              const root = event.currentTarget.closest(".pb-root");
              if (root !== null) {
                picture(root);
              }
            }}
          >
            {pictureNote === "" ? "Картинка маршрута (с ответом!)" : pictureNote}
          </Button>
        </div>
      ) : null}
    </>
  );
}

/**
 * «Куда летим?» of the day: find the mystery city by flying between cities and reading the clues.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Flights(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, flightsStateSchema, props.requestedDay);
  const query = useQuery({ queryFn: load, queryKey: ["kuda-letim"], staleTime: Infinity });
  const [pending, setPending] = useState<City | null>(null);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const loaded = query.data;
  const state = store.state ?? EMPTY;
  const schedule =
    loaded === undefined || store.day === null ? undefined : loaded.days[String(store.day)];
  const game = useMemo(
    () =>
      loaded === undefined || schedule === undefined || store.day === null
        ? null
        : replay(loaded.cities, schedule, store.day, state),
    [loaded, schedule, store.day, state],
  );

  const push = (current: Flight, event: FlightEvent, gaveUp: boolean): void => {
    if (loaded === undefined || schedule === undefined || store.day === null) {
      return;
    }
    const next: FlightsState = { events: [...state.events, event], gaveUp };
    const after = replay(loaded.cities, schedule, store.day, next) ?? current;
    const last = after.feed.at(-1);
    setPending(null);
    setConfirming(false);
    if (after.won) {
      setMessage(`Город найден: ${after.mystery.name}`);
      mascotReact("kuda-letim", "win");
    } else {
      mascotReact("kuda-letim", "step");
      setMessage(last === undefined ? "" : last.texts.join(". "));
    }
    let summary: string | undefined;
    if (after.won) {
      summary = `${String(after.flights)}/${String(MAX_FLIGHTS)}`;
    } else if (after.lost) {
      summary = "не найден";
    }
    store.save(next, summary);
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      {query.isError ? "Не удалось загрузить города и карту." : "На этот день города нет."}
    </p>
  );
  if (loaded !== undefined && game !== null && store.day !== null) {
    const over = isOver(game);
    const hint = nextHint(game);
    body = (
      <>
        {over ? (
          <Result
            game={game}
            day={store.day}
            gaveUp={state.gaveUp}
            world={loaded.world}
            onAnnounce={setMessage}
          />
        ) : null}
        <WorldMap
          world={loaded.world}
          dots={loaded.cities.slice(0, DOTS)}
          visited={game.visited}
          current={game.current}
          pending={pending}
          answer={over ? game.mystery : null}
          onPick={(city) => {
            setPending(city);
            setMessage(`Выбран: ${city.name}`);
          }}
        />
        {over ? null : (
          <>
            <p className="pb-body">
              <strong>
                {game.current.name} · перелёт {game.flights + 1} из {MAX_FLIGHTS}
              </strong>{" "}
              <span className="pb-muted">· {game.km.toLocaleString("ru-RU")} км</span>
            </p>
            <Known game={game} />
            <Search
              cities={loaded.cities}
              game={game}
              pending={pending}
              onPick={setPending}
              onFly={(city) => {
                push(game, { fly: city.idx }, false);
              }}
              onMessage={setMessage}
            />
            <p className="pb-body pb-muted kr-acro__verdict">{message}</p>
            <div className="kr-row">
              <Button
                variant="secondary"
                disabled={hint === null}
                onClick={() => {
                  push(game, { hint: true }, false);
                }}
              >
                {hint === null
                  ? "Подсказок не осталось"
                  : `Подсказка: ${HINT_NAMES[hint]} (осталось ${String(MAX_HINTS - game.hints)})`}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirming) {
                    setConfirming(false);
                    setPending(null);
                    setMessage(`Ответ: ${game.mystery.name}`);
                    store.save({ events: state.events, gaveUp: true }, "не найден");
                  } else {
                    setConfirming(true);
                  }
                }}
              >
                {confirming ? "Показать ответ — подтвердить" : "Показать ответ"}
              </Button>
            </div>
          </>
        )}
        <Feed game={game} />
        {over ? (
          <p className="pb-body">
            <Link className="kr-link" to="/">
              Сыграть в другие игры дня
            </Link>
          </p>
        ) : null}
      </>
    );
  }

  return (
    <GameShell
      game={GAME}
      day={store.day}
      ready={store.ready && (loaded !== undefined || query.isError)}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      onReset={() => {
        setPending(null);
        setMessage("");
        setConfirming(false);
        store.reset();
      }}
      rules={
        <ol className="kr-rules pb-body">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={game !== null && isOver(game) ? "end" : "play"}
      announcement={message}
      overlay={game?.won === true ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
