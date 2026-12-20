import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import {
  finishTitle,
  flightMs,
  LADDER,
  ladderRunMs,
  MILESTONES,
  poseAfter,
  prizeOf,
  routeAt,
  TASKS,
  ZONES,
} from "@/lib/games/krillioner";
import type { Pose } from "@/lib/games/krillioner";

import { Chair, SHRIMP } from "./Chair";
import { Road } from "./Road";

const GROUND = 512;
const CENTRE = 800;
const FULL = 0.68;
const TOP = LADDER.length;

const SPIN_MS = 600;
const HOLD_MS = 900;

const ANSWERS = [0, 1, 7, 10, 13, TOP];
const STEPS = LADDER.map((_, index) => TOP - index);

type Phase = "idle" | "ladder" | "spin" | "dash" | "card";

function money(sum: number): string {
  return `${sum.toLocaleString("ru-RU")} ₽`;
}

function wheelsOf(phase: Phase): "still" | "roll" | "spin" {
  if (phase === "spin") {
    return "spin";
  }
  return phase === "dash" ? "roll" : "still";
}

function rowState(step: number, lit: number, stopped: boolean): string {
  if (step === lit) {
    return stopped ? "current" : "run";
  }
  return step < lit ? "passed" : "rest";
}

/**
 * The animations of «Кто хочет стать криллионером?» on one screen: the chair's flight along one road
 * from the host's desk towards the palace, as far as the day's total reaches and the longer the further;
 * wheels spinning in place after an empty answer, a flash after a million,
 * the highlight running up the ladder, and the card of the finished day.
 *
 * @returns The demonstration page.
 */
export function KrillionerDemo(): ReactElement {
  const [task, setTask] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pose, setPose] = useState<Pose>("think");
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [total, setTotal] = useState(0);
  const [route, setRoute] = useState(0);
  const [flight, setFlight] = useState(0);
  const timers = useRef<Array<number>>([]);

  const later = useCallback((ms: number, run: () => void): void => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);
  const clear = useCallback((): void => {
    for (const timer of timers.current) {
      window.clearTimeout(timer);
    }
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  const settle = (done: number, at: number): void => {
    later(at, () => {
      setTask(done);
      if (done >= TASKS) {
        setPhase("card");
        return;
      }
      setPhase("idle");
      setPose("think");
    });
  };

  const answer = (earned: number): void => {
    const done = task + 1;
    const run = ladderRunMs(earned);
    const sum = total + prizeOf(earned);
    const target = routeAt(sum);
    const fly = flightMs(target - route, earned);
    setStep(earned);
    setLit(0);
    setStopped(false);
    setPhase("ladder");
    for (let row = 1; row <= earned; row += 1) {
      later((run / earned) * row, () => {
        setLit(row);
      });
    }
    later(run, () => {
      setStopped(true);
      setPose(poseAfter(earned));
      setTotal(sum);
    });
    if (fly <= 0) {
      later(run + HOLD_MS, () => {
        setPhase("spin");
      });
      settle(done, run + HOLD_MS + SPIN_MS);
      return;
    }
    later(run + HOLD_MS, () => {
      setPhase("dash");
      setPose("hold");
      setFlight(fly);
      setRoute(target);
    });
    settle(done, run + HOLD_MS + fly);
  };

  const reset = (): void => {
    clear();
    setTask(0);
    setPhase("idle");
    setPose("think");
    setStep(0);
    setLit(0);
    setStopped(false);
    setTotal(0);
    setFlight(0);
    setRoute(0);
  };

  const idle = phase === "idle";
  const place = ZONES[Math.round(route)]?.name ?? "";
  const flash = phase === "dash" && step === TOP;

  return (
    <div className="pb-root kr-hub">
      <header className="kr-hub__top kr-answer">
        <Link className="kr-link" to="/">
          ← Все игры
        </Link>
        <h1 className="pb-title">Кто хочет стать криллионером?</h1>
        <p className="pb-caption pb-muted">Демонстрация анимаций</p>
      </header>
      <main className="kr-hub__main krl">
        <div className="krl-stage" data-phase={phase}>
          <Road route={route} duration={flight} />
          <svg
            className="krl-svg"
            viewBox="0 0 1600 560"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label={`Креветка в кресле. ${place}`}
          >
            <rect className="krl-flash" data-on={flash} width="1600" height="560" />
            <g
              className="krl-chair"
              style={cssVars({
                "--krl-k": FULL,
                "--krl-ms": `${String(flight)}ms`,
                "--krl-x": `${String(CENTRE)}px`,
                "--krl-y": `${String(GROUND)}px`,
              })}
            >
              <g className="krl-chair__jet" key={`${String(task)}-${phase}`}>
                <g transform="translate(-200 -560)">
                  <path
                    className="krl-exhaust"
                    d="M100 440 20 425 -40 455 -150 470 -40 485 20 515 100 500Z"
                  />
                  <Chair pose={pose} wheels={wheelsOf(phase)} fast={phase === "dash"} />
                </g>
              </g>
            </g>
          </svg>
          <ol className="krl-ladder" data-open={phase === "ladder"} aria-label="Шкала сумм">
            {STEPS.map((row) => {
              const state = rowState(row, lit, stopped);
              return (
                <li
                  key={row}
                  className="krl-row"
                  data-state={state}
                  data-mile={MILESTONES.includes(row)}
                  aria-current={state === "current" ? "step" : undefined}
                >
                  {state === "current" ? (
                    <img
                      className="krl-row__mark"
                      src={SHRIMP.think}
                      alt=""
                      width={22}
                      height={21}
                    />
                  ) : null}
                  {money(prizeOf(row))}
                </li>
              );
            })}
          </ol>
          <div className="krl-card" data-open={phase === "card"} aria-hidden={phase !== "card"}>
            <p className="kr-card__title">{finishTitle(total)}</p>
            <p className="pb-body">{money(total)}</p>
          </div>
        </div>
        <p className="pb-body" role="status">
          {`${place} · ${money(total)} · ${String(task)} / ${String(TASKS)}`}
        </p>
        <div className="kr-row" role="group" aria-label="Ответ на задание">
          {ANSWERS.map((earned) => (
            <Button
              key={earned}
              variant="secondary"
              className="kr-solid"
              disabled={!idle}
              onClick={() => {
                answer(earned);
              }}
            >
              {money(prizeOf(earned))}
            </Button>
          ))}
          <Button variant="ghost" onClick={reset}>
            Сначала
          </Button>
        </div>
      </main>
    </div>
  );
}
