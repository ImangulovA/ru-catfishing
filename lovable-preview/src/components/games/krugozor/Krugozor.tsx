import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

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
  HEARTS,
  isPlayable,
  krugozorDaySchema,
  krugozorStateSchema,
  newKrugozorState,
  openAnswers,
  orbParts,
  orbsOf,
  WIN_ORBS,
} from "@/lib/games/krugozor";
import type { KrugozorDay, KrugozorState, OrbPart, Quiz, QuizState } from "@/lib/games/krugozor";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";

import { GroupsBody, ItemsBody, PairsBody } from "./QuizBodies";

const GAME = hubGame("krugozor");
const ORBS_PER_QUIZ = 3;
const SHARE_ORBS = ["🟡", "🟢", "🔵", "🟣"];
const ORB_COLORS = [
  "var(--pb-accent)",
  "var(--pb-ok)",
  "var(--pb-text)",
  "var(--pb-muted)",
];
const RULES = [
  "Каждый день 4 викторины. Решайте в любом порядке.",
  "В каждой викторине 3 орба: за 2, 5 и 10 верных ответов. В коротких викторинах пороги ниже. Орб заполняется долями с каждым верным ответом.",
  "У викторины 3 сердца. Ошибка стоит одно сердце, повтор того же неверного ответа — ничего.",
  "Сердца кончились — счёт викторины записан. Доиграть можно на интерес, но уже не в зачёт.",
  "Мелкие опечатки засчитываются, ё и е не различаются.",
  "День взят, если собрано 6 орбов из 12.",
];

const ORB_RADIUS = 0.8;
const TURN = 2 * Math.PI;

function wedge(share: number): string {
  const angle = share * TURN;
  const x = (ORB_RADIUS * Math.sin(angle)).toFixed(4);
  const y = (-ORB_RADIUS * Math.cos(angle)).toFixed(4);
  const large = share > 1 / 2 ? 1 : 0;
  return `M0 0 L0 ${String(-ORB_RADIUS)} A${String(ORB_RADIUS)} ${String(ORB_RADIUS)} 0 ${String(large)} 1 ${x} ${y} Z`;
}

function Orb(props: { part: OrbPart }): ReactElement {
  const { filled, of } = props.part;
  const full = filled >= of;
  return (
    <svg className="kr-orb" viewBox="-1 -1 2 2" aria-hidden="true">
      <circle r={ORB_RADIUS} className={cx("kr-orb__ring", full && "kr-orb__ring--full")} />
      {filled > 0 && !full ? <path d={wedge(filled / of)} className="kr-orb__fill" /> : null}
      {of > 1 && !full
        ? Array.from({ length: of }, (_, index) => {
            const angle = (index / of) * TURN;
            return (
              <line
                key={index}
                className="kr-orb__spoke"
                x1="0"
                y1="0"
                x2={(ORB_RADIUS * Math.sin(angle)).toFixed(4)}
                y2={(-ORB_RADIUS * Math.cos(angle)).toFixed(4)}
              />
            );
          })
        : null}
    </svg>
  );
}

function Meter(props: { quiz: Quiz; state: QuizState; color: string }): ReactElement {
  const orbs = orbsOf(props.quiz, props.state);
  const hearts = Math.max(0, props.state.hearts);
  return (
    <span className="kr-meter" style={cssVars({ "--kr-orb": props.color })}>
      <span className="kr-meter__orbs">
        {orbParts(props.quiz, props.state).map((part, index) => (
          <Orb key={index} part={part} />
        ))}
      </span>
      <span className="kr-meter__hearts" aria-hidden="true">
        {Array.from({ length: HEARTS }, (_, index) => (
          <span key={index} className={cx(index >= hearts && "kr-meter__heart--lost")}>
            ♥
          </span>
        ))}
      </span>
      <span className="sr-only">
        орбов: {orbs} из {ORBS_PER_QUIZ}, сердец: {hearts} из {HEARTS}
      </span>
    </span>
  );
}

function statusOf(state: QuizState): string {
  if (!state.done) {
    return Object.keys(state.ok).length > 0 || state.hearts < HEARTS ? "в процессе" : "";
  }
  if (isPlayable(state)) {
    return "на интерес";
  }
  if (state.gaveUp) {
    return "ответы открыты";
  }
  return state.scored === null ? "готово" : "сердца кончились";
}

function QuizView(props: {
  quiz: Quiz;
  state: QuizState;
  color: string;
  onBack: () => void;
  onChange: (next: QuizState, message: string) => void;
}): ReactElement {
  const { quiz, state, color, onBack, onChange } = props;
  const [confirming, setConfirming] = useState(false);
  const playable = isPlayable(state);
  let body: ReactElement;
  if (quiz.engine === "pairs") {
    body = <PairsBody quiz={quiz} state={state} onChange={onChange} />;
  } else if (quiz.engine === "groups") {
    body = <GroupsBody quiz={quiz} state={state} onChange={onChange} />;
  } else {
    body = <ItemsBody quiz={quiz} state={state} onChange={onChange} />;
  }
  return (
    <>
      <div className="kr-quizhead">
        <Button variant="ghost" onClick={onBack}>
          ← Все викторины
        </Button>
        <Meter quiz={quiz} state={state} color={color} />
      </div>
      <div className="kr-answer">
        <h2 className="pb-question">{quiz.title}</h2>
        <p className="pb-body">{quiz.prompt}</p>
      </div>
      {state.done ? (
        <p className="pb-body">
          <strong>
            {orbsOf(quiz, state)} из {ORBS_PER_QUIZ} орбов.
          </strong>{" "}
          {playable
            ? "Сердца кончились, счёт записан. Дальше — не в зачёт."
            : (quiz.note ?? "")}
        </p>
      ) : null}
      {body}
      {playable ? (
        <div className="kr-row">
          <Button
            variant="secondary"
            onClick={() => {
              if (state.done || confirming) {
                setConfirming(false);
                onChange(openAnswers(state), "Ответы открыты");
              } else {
                setConfirming(true);
              }
            }}
          >
            {state.done ? "Показать ответы" : null}
            {!state.done && confirming ? "Показать ответы — подтвердить" : null}
            {!state.done && !confirming ? "Показать ответы" : null}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function ListView(props: {
  day: KrugozorDay;
  dayIndex: number;
  state: KrugozorState;
  onOpen: (index: number) => void;
  onAnnounce: (text: string) => void;
}): ReactElement {
  const { day, dayIndex, state, onOpen, onAnnounce } = props;
  const per = day.puzzles.map((quiz, index) => {
    const quizState = state.quizzes[index];
    return quizState === undefined ? 0 : orbsOf(quiz, quizState);
  });
  const total = per.reduce((sum, orbs) => sum + orbs, 0);
  const finished = state.quizzes.every((quiz) => quiz.done);
  const won = total >= WIN_ORBS;
  const row = per
    .map(
      (orbs, index) =>
        (SHARE_ORBS[index % SHARE_ORBS.length] ?? "").repeat(orbs) +
        "⚪".repeat(ORBS_PER_QUIZ - orbs),
    )
    .join(" ");
  return (
    <>
      {finished ? (
        <>
          <p className={cx("pb-status pb-status--lg", won ? "pb-status--ok" : "pb-status--bad")}>
            <span className="pb-status__dot" aria-hidden="true" />
            {won ? "🏆 День взят!" : "В этот раз не хватило орбов"}
          </p>
          <h2 className="pb-question">{total} из 12 орбов</h2>
          <ShareButton
            text={`${LIVE_SITE}${GAME.path} #${String(dayIndex)} -- ${won ? "🏆 " : ""}${String(total)}/12 орбов\n${row}`}
            label="Поделиться"
            copied="Скопировано!"
            manual="Скопируйте результат вручную:"
            onAnnounce={onAnnounce}
          />
        </>
      ) : (
        <p className="pb-body">
          <strong>
            {total >= WIN_ORBS
              ? `${String(total)}/12 — день взят!`
              : `${String(total)}/12 · до победы ${String(WIN_ORBS - total)}`}
          </strong>
        </p>
      )}
      <ul className="kr-stack">
        {day.puzzles.map((quiz, index) => {
          const quizState = state.quizzes[index];
          return quizState === undefined ? null : (
            <li key={quiz.id}>
              <Button
                variant="ghost"
                className="kr-card kr-quizcard kr-bubbles"
                onClick={() => {
                  onOpen(index);
                }}
              >
                <span className="kr-row kr-quizcard__head">
                  <span className="kr-card__title">{quiz.title}</span>
                  <Meter quiz={quiz} state={quizState} color={ORB_COLORS[index % ORB_COLORS.length] ?? ""} />
                </span>
                <span className="pb-body">{quiz.prompt}</span>
                <span className="pb-caption pb-muted">
                  {quiz.section}
                  {statusOf(quizState) === "" ? "" : ` · ${statusOf(quizState)}`}
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
      {finished ? (
        <p className="pb-body">
          <Link className="kr-link" to="/">
            Сыграть в другие игры дня
          </Link>
        </p>
      ) : null}
    </>
  );
}

/**
 * Кругозор of the day: four short quizzes, three hearts and three orbs in each.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Krugozor(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, krugozorStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("krugozor", store.day ?? 0, krugozorDaySchema),
    enabled: store.day !== null,
  });
  const [open, setOpen] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const state = day === undefined ? null : (store.state ?? newKrugozorState(day));
  const finished = state?.quizzes.every((quiz) => quiz.done) ?? false;

  let body: ReactNode = (
    <p className="pb-body" role="status">
      На этот день викторин пока нет.
    </p>
  );
  if (day !== undefined && state !== null && store.day !== null) {
    const quiz = open === null ? undefined : day.puzzles[open];
    const quizState = open === null ? undefined : state.quizzes[open];
    if (open !== null && quiz !== undefined && quizState !== undefined) {
      body = (
        <QuizView
          key={quiz.id}
          quiz={quiz}
          state={quizState}
          color={ORB_COLORS[open % ORB_COLORS.length] ?? ""}
          onBack={() => {
            setOpen(null);
          }}
          onChange={(next, message) => {
            const quizzes = state.quizzes.with(open, next);
            const total = day.puzzles.reduce((sum, puzzle, index) => {
              const each = quizzes[index];
              return each === undefined ? sum : sum + orbsOf(puzzle, each);
            }, 0);
            setAnnouncement(message);
            const right = (each: typeof next): number =>
              Object.values(each.ok).filter(Boolean).length;
            if (quizzes.every((each) => each.done)) {
              mascotReact("krugozor", "win");
            } else if (next.hearts < quizState.hearts) {
              mascotReact("krugozor", "bad");
            } else if (right(next) > right(quizState)) {
              mascotReact("krugozor", "good");
            }
            store.save(
              { quizzes },
              quizzes.every((each) => each.done) ? `${String(total)}/12` : undefined,
            );
          }}
        />
      );
    } else {
      body = (
        <ListView
          day={day}
          dayIndex={store.day}
          state={state}
          onOpen={setOpen}
          onAnnounce={setAnnouncement}
        />
      );
    }
  }

  return (
    <GameShell
      game={GAME}
      day={store.day}
      ready={store.ready && (day !== undefined || query.isError)}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      onReset={() => {
        setOpen(null);
        store.reset();
      }}
      rules={
        <ol className="kr-rules pb-body">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={open === null ? "list" : `quiz-${String(open)}`}
      announcement={announcement}
      overlay={finished && open === null ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
