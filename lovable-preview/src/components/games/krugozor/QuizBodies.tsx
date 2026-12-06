import { useEffect, useRef, useState } from "react";
import type { ReactElement, SubmitEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import {
  isPlayable,
  leftInGroups,
  lostAt,
  maskHint,
  sortCard,
  submitAnswer,
  triedPartners,
  tryPair,
} from "@/lib/games/krugozor";
import { cardExtra, extrasSource } from "@/lib/games/krugozor-extras";
import type { Quiz, QuizItem, QuizState, Verdict } from "@/lib/games/krugozor";

const ZOOM = [3.2, 2, 1.35];
const PIXELS = [10, 20, 40];
const OPEN = 3;
const PERCENT = 100;

export interface BodyProps<Kind extends Quiz["engine"]> {
  /** The quiz. */
  quiz: Extract<Quiz, { engine: Kind }>;
  /** Its state. */
  state: QuizState;
  /** Saves a new state and says what happened. */
  onChange: (next: QuizState, message: string) => void;
}

/**
 * The mark next to a wrong answer: broken hearts for the hearts gone so far, a cross once the score is recorded.
 *
 * @param props - Quiz state and the key of the answer.
 * @returns The mark.
 */
export function MissMark(props: { state: QuizState; at: string }): ReactElement {
  const lost = lostAt(props.state, props.at);
  return (
    <span className="kr-miss">
      <span aria-hidden="true">{lost === 0 ? "✗" : "💔".repeat(lost)}</span>
      <span className="sr-only">
        {lost === 0 ? "неверно, не в зачёт" : `неверно, потеряно сердец: ${String(lost)}`}
      </span>
    </span>
  );
}

type Side = "left" | "right";

const COLUMN: Record<Side, { tag: string; name: string }> = {
  left: { name: "Столбец А", tag: "А" },
  right: { name: "Столбец Б", tag: "Б" },
};

/**
 * Two columns to match: pick one on each side. Found pairs gather on top;
 * a miss is marked on the two cards until the next pick, and partners already
 * missed with the picked card are crossed out.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function PairsBody(props: BodyProps<"pairs">): ReactElement {
  const { quiz, state, onChange } = props;
  const [picked, setPicked] = useState<{ side: Side; index: number } | null>(null);
  const [missed, setMissed] = useState<{ left: number; right: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const playable = isPlayable(state);
  const solved = quiz.lorder.filter((index) => state.ok[String(index)] === true);
  const open = quiz.lorder.filter((index) => state.ok[String(index)] !== true);
  const solvedCount = solved.length;
  const seen = useRef(solvedCount);
  const tried = picked === null ? [] : triedPartners(state, picked.side, picked.index);

  useEffect(() => {
    if (seen.current !== solvedCount) {
      seen.current = solvedCount;
      board.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }
  }, [solvedCount]);

  const pick = (side: Side, index: number): void => {
    setMissed(null);
    if (picked === null || picked.side === side) {
      setPicked(picked?.side === side && picked.index === index ? null : { index, side });
      return;
    }
    const left = side === "left" ? index : picked.index;
    const right = side === "right" ? index : picked.index;
    const next = tryPair(quiz, state, left, right);
    setPicked(null);
    if (next === state) {
      return;
    }
    const pair = `${quiz.left[left] ?? ""} — ${quiz.right[right] ?? ""}`;
    if (left === right) {
      onChange(next, `Верно: ${pair}`);
    } else {
      setMissed({ left, right });
      onChange(next, `Неверно: ${pair}`);
    }
  };

  const column = (side: Side): ReactElement => {
    const labels = side === "left" ? quiz.left : quiz.right;
    return (
      <div className={cx("kr-col", `kr-col--${side}`)} role="group" aria-label={COLUMN[side].name}>
        <p className="kr-col__head" aria-hidden="true">
          <span className="kr-col__tag">{COLUMN[side].tag}</span>
          {COLUMN[side].name}
        </p>
        {(side === "left" ? quiz.lorder : quiz.rorder)
          .filter((index) => state.ok[String(index)] !== true)
          .map((index) => {
            const isTried = picked !== null && picked.side !== side && tried.includes(index);
            const isMissed = missed !== null && missed[side] === index;
            return (
              <button
                key={index}
                type="button"
                className={cx(
                  "pb-chip kr-option",
                  isTried && "kr-option--tried",
                  isMissed && "kr-option--miss",
                )}
                aria-pressed={picked?.side === side && picked.index === index}
                disabled={isTried}
                onClick={() => {
                  pick(side, index);
                }}
              >
                {labels[index]}
                {isTried ? <span className="sr-only"> — эту пару уже пробовали</span> : null}
                {isMissed ? <span className="sr-only"> — не пара</span> : null}
              </button>
            );
          })}
      </div>
    );
  };

  return (
    <section className="kr-match" aria-label="Соберите пары">
      <div className="kr-match__done">
        <p className="kr-match__count">
          {solvedCount} / {quiz.left.length}
        </p>
        {solvedCount > 0 ? (
          <ul className="kr-match__pairs" aria-label="Собранные пары">
            {solved.map((index) => (
              <li key={index} className="kr-match__pair">
                <span className="kr-match__a">{quiz.left[index]}</span>
                <span className="kr-match__b">{quiz.right[index]}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {state.wrongPairs.length > 0 ? (
          <ul className="kr-match__pairs kr-match__pairs--miss" aria-label="Неверные пары">
            {state.wrongPairs.map((pair) => {
              const [left, right] = pair.split("-").map(Number);
              return (
                <li key={pair} className="kr-match__pair">
                  <span className="kr-match__a">{quiz.left[left ?? -1]}</span>
                  <span className="kr-match__b">{quiz.right[right ?? -1]}</span>
                  <MissMark state={state} at={`p${pair}`} />
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {playable ? (
        <>
          <div className="kr-pairs" ref={board}>
            {column("left")}
            {column("right")}
          </div>
        </>
      ) : null}
      {!playable && open.length > 0 ? (
        <div className="kr-match__done">
          <p className="kr-match__count">Не собрано</p>
          <ul className="kr-match__pairs kr-match__pairs--open" aria-label="Несобранные пары">
            {open.map((index) => (
              <li key={index} className="kr-match__pair">
                <span className="kr-match__a">{quiz.left[index]}</span>
                <span className="kr-match__b">{quiz.right[index]}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function RevealImage(props: {
  item: QuizItem;
  mode: "zoom" | "pixel" | "full";
  level: number;
  label: string;
}): ReactElement | null {
  const { item, mode, level, label } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const open = level >= OPEN;
  const source = item.img ?? "";

  useEffect(() => {
    const node = canvas.current;
    if (node === null || mode !== "pixel" || open) {
      return;
    }
    const image = new Image();
    image.addEventListener("error", () => {
      setFailed(true);
    });
    image.addEventListener("load", () => {
      const width = PIXELS[level] ?? image.width;
      node.width = width;
      node.height = Math.max(1, Math.round((image.height * width) / image.width));
      node.getContext("2d")?.drawImage(image, 0, 0, node.width, node.height);
    });
    image.src = source;
  }, [source, mode, level, open]);

  const focus =
    item.focus === undefined
      ? "50% 40%"
      : `${String(item.focus[0] * PERCENT)}% ${String(item.focus[1] * PERCENT)}%`;
  if (failed) {
    return null;
  }
  return (
    <figure className="kr-answer-image">
      <div className={cx("kr-reveal", (open || mode === "full") && "kr-reveal--whole")}>
        {mode === "pixel" && !open ? (
          <canvas ref={canvas} className="kr-reveal__pixels" role="img" aria-label={label} />
        ) : (
          <img
            src={source}
            alt={label}
            loading="lazy"
            draggable={false}
            onError={() => {
              setFailed(true);
            }}
            style={cssVars({
              "--kr-focus": open ? "50% 50%" : focus,
              "--kr-zoom": mode === "zoom" && !open ? String(ZOOM[level] ?? 1) : "1",
            })}
          />
        )}
      </div>
      {open && item.credit !== undefined ? (
        <figcaption className="pb-caption pb-muted">
          {item.link === undefined ? (
            item.credit
          ) : (
            <a className="kr-link" href={item.link} target="_blank" rel="noopener noreferrer">
              {item.credit}
              <span className="sr-only"> (в новой вкладке)</span>
            </a>
          )}
        </figcaption>
      ) : null}
    </figure>
  );
}

const VERDICTS: Record<Verdict, string> = {
  ignored: "",
  repeat: "Этот ответ уже пробовали",
  right: "Верно",
  wrong: "Неверно",
};

/**
 * Questions answered by typing, with a picture to recognise in the «reveal» quizzes.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function ItemsBody(props: BodyProps<"input" | "reveal">): ReactElement {
  const { quiz, state, onChange } = props;
  const [repeated, setRepeated] = useState<number | null>(null);
  const playable = isPlayable(state);

  const submit = (event: SubmitEvent<HTMLFormElement>, index: number, item: QuizItem): void => {
    event.preventDefault();
    const field = event.currentTarget.querySelector<HTMLInputElement>("input");
    const checked = submitAnswer(quiz, state, index, item, field?.value ?? "");
    setRepeated(checked.verdict === "repeat" ? index : null);
    if (checked.verdict === "right" || checked.verdict === "wrong") {
      event.currentTarget.reset();
    }
    onChange(checked.state, VERDICTS[checked.verdict]);
  };

  return (
    <ol className="kr-stack">
      {quiz.items.map((item, index) => {
        const key = String(index);
        const solved = state.ok[key] === true;
        const wrong = state.guesses[key] ?? [];
        const mask = quiz.engine === "reveal" ? maskHint(item.a, wrong.length) : "";
        const fieldId = `${quiz.id}-${key}`;
        return (
          <li key={item.q} className="kr-card">
            {quiz.engine === "reveal" && item.img !== undefined ? (
              <RevealImage
                item={item}
                mode={quiz.mode}
                level={solved || !playable ? OPEN : Math.min(wrong.length, 2)}
                label={`Картинка ${String(index + 1)}`}
              />
            ) : null}
            <label className="pb-body" htmlFor={fieldId}>
              {item.q}
            </label>
            {wrong.length > 0 ? (
              <ul className="kr-guesses" aria-label="Неверные ответы">
                {wrong.map((guess) => (
                  <li key={guess}>
                    <s>{guess}</s>
                    <MissMark state={state} at={`g${key}:${guess}`} />
                  </li>
                ))}
              </ul>
            ) : null}
            {solved || !playable ? (
              <p className={cx("pb-status pb-status--md", solved ? "pb-status--ok" : "pb-muted")}>
                {solved ? <span className="pb-status__dot" aria-hidden="true" /> : null}
                {item.a}
              </p>
            ) : (
              <form
                className="kr-field"
                onSubmit={(event) => {
                  submit(event, index, item);
                }}
              >
                {mask === "" ? null : (
                  <p
                    className="pb-body kr-mask"
                    aria-label={`Подсказка: в ответе букв — ${String(mask.replaceAll(" ", "").length)}`}
                  >
                    {mask}
                  </p>
                )}
                <div className="kr-answer-row">
                  <input
                    id={fieldId}
                    name="answer"
                    className="kr-input"
                    autoComplete="off"
                    placeholder="Ваш ответ"
                  />
                  <Button type="submit" variant="secondary" className="kr-solid">
                    OK
                  </Button>
                </div>
                {repeated === index ? <p className="kr-error">Этот ответ уже пробовали</p> : null}
              </form>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Cards to sort into groups: every card is on screen at once and takes one click.
 * The line on top says how many cards of each group are still to sort.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function GroupsBody(props: BodyProps<"groups">): ReactElement {
  const { quiz, state, onChange } = props;
  const playable = isPlayable(state);
  const left = leftInGroups(quiz, state);
  const source = extrasSource(quiz.id);
  return (
    <>
      <p className="kr-left" aria-label="Осталось">
        {quiz.labels.map((label, group) => (
          <span key={label} className="kr-left__group">
            <b>{left[group] ?? 0}</b> {label}
          </span>
        ))}
      </p>
      <ul className="kr-sort">
        {quiz.cards.map((card, index) => {
          const result = state.ok[String(index)];
          const answered = result !== undefined || !playable;
          const extra = answered ? cardExtra(quiz.id, card.t) : null;
          return (
            <li
              key={card.t}
              className={cx(
                "kr-sortrow",
                result === true && "kr-sortrow--win",
                result === false && "kr-sortrow--miss",
              )}
            >
              <span className="kr-sortrow__text">{card.t}</span>
              {answered ? (
                <span className="kr-sortrow__label">
                  {quiz.labels[card.g]}
                  {result === false ? <MissMark state={state} at={`c${String(index)}`} /> : null}
                </span>
              ) : (
                <span className="kr-sortrow__btns">
                  {quiz.labels.map((label, group) => (
                    <Button
                      key={label}
                      variant="secondary"
                      className={cx(
                        "kr-option kr-sortrow__btn",
                        group % 2 === 0 ? "kr-sortrow__btn--first" : "kr-sortrow__btn--second",
                      )}
                      aria-label={`${card.t}: ${label}`}
                      onClick={() => {
                        const right = card.g === group;
                        onChange(sortCard(quiz, state, index, right), right ? "Верно" : "Неверно");
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </span>
              )}
              {extra?.note === undefined ? null : (
                <span className="kr-sortrow__note">
                  {extra.note}
                  {extra.link === undefined ? null : (
                    <>
                      {" "}
                      <a
                        className="kr-link"
                        href={extra.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {extra.link.label}
                        <span className="sr-only"> (в новой вкладке)</span>
                      </a>
                    </>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {source === null ? null : <p className="pb-caption pb-muted">{source}</p>}
    </>
  );
}
