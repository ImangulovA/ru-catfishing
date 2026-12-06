import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { Mascot } from "@/components/games/Mascot";
import { RU_TUTORIAL, useTutorial } from "@/components/games/Tutorial";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import hook from "@/design-system/reading-room/assets/kotoryb-hook.webp";
import { GameScreen } from "@/design-system/reading-room/GameScreen";
import { usePlayer } from "@/hooks/use-player";
import { decodeReveal, isAccepted } from "@/lib/game/answer";
import { currentDay, formatDay, resolveDay } from "@/lib/game/calendar";
import { dayQuery } from "@/lib/game/day";
import {
  computeStats,
  dateKey,
  emptyRecord,
  GREAT_SCORE,
  pointsOf,
  recordOf,
  scenarioPlayer,
} from "@/lib/game/player";
import type { Player, Result, Scenario } from "@/lib/game/player";
import { lessonOf } from "@/lib/games/lessons";
import { mascotReact } from "@/lib/games/mascot-store";
import { shouldShowRules, shouldShowSignInPrompt } from "@/lib/onboarding";

import { EndPanel } from "./EndPanel";
import { RulesDialog } from "./GameDialogs";
import { KotorybHeader } from "./KotorybHeader";
import { GUESS_FORM_ID, PuzzlePanel } from "./PuzzlePanel";
import { RevealPanel, revealStatus } from "./RevealPanel";
import { ScenarioBar } from "./ScenarioBar";

interface Answer {
  /** Day being played. */
  dayIndex: number;
  /** Index of today's day. */
  today: number;
  /** Index of the article. */
  index: number;
  /** Outcome to save. */
  result: Result;
  /** Typed guess, or null to keep the saved one. */
  guess: string | null;
  /** Current time in ms since epoch. */
  now: number;
}

function withResult(player: Readonly<Player>, answer: Readonly<Answer>): Player {
  const { dayIndex, today, index, result, guess, now } = answer;
  const record = recordOf(player, dayIndex) ?? emptyRecord(dayIndex === today);
  const date = dateKey(now);
  return {
    ...player,
    days: {
      ...player.days,
      [String(dayIndex)]: {
        ...record,
        guesses: guess === null ? record.guesses : record.guesses.with(index, guess.trim()),
        results: record.results.with(index, result),
      },
    },
    playedDates: player.playedDates.includes(date)
      ? player.playedDates
      : [...player.playedDates, date],
  };
}

/**
 * The whole Которыб game: first-visit rules, the articles, the answers and the results of the day.
 *
 * @param props - The day asked for in the address, if any; today's day otherwise.
 * @returns The game page.
 */
export function Game(props: { requestedDay: number | undefined }): ReactElement {
  const { player, now, setPlayer } = usePlayer();
  const [revealed, setRevealed] = useState<number | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const lastPhase = useRef<string | null>(null);

  const today = now === null ? null : currentDay(now);
  const dayIndex = now === null ? null : resolveDay(props.requestedDay, now);
  const query = useQuery({ ...dayQuery(dayIndex ?? 0), enabled: dayIndex !== null });
  const day = query.data;
  const ready =
    player !== null && now !== null && today !== null && dayIndex !== null && day !== undefined;
  const record = ready ? (recordOf(player, dayIndex) ?? emptyRecord(dayIndex === today)) : null;
  const onboarding = ready
    ? {
        now,
        playedDays: player.playedDates.length,
        rulesSeen: player.rulesSeen,
        signedIn: player.user !== null,
        snoozedAt: player.snoozedAt,
      }
    : null;
  const open = record === null ? -1 : record.results.indexOf(null);
  let phase = "loading";
  if (onboarding !== null) {
    if (revealed !== null) {
      phase = `reveal-${String(revealed)}`;
    } else if (shouldShowRules(onboarding)) {
      phase = "intro";
    } else {
      phase = open === -1 ? "end" : `puzzle-${String(open)}`;
    }
  }

  const tutorial = useTutorial({
    active: phase === "intro",
    lesson: lessonOf("kotoryb"),
    onDone: () => {
      if (player !== null) {
        setPlayer({ ...player, rulesSeen: true });
      }
    },
    words: RU_TUTORIAL,
  });
  const focusPhase = phase === "intro" ? tutorial.phase : phase;
  const playing = phase.startsWith("puzzle-");

  useEffect(() => {
    if (playing) {
      mascotReact("kotoryb", "hello");
    }
  }, [playing]);

  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = focusPhase;
    if (previous !== null && previous !== "loading" && previous !== focusPhase) {
      panel.current?.focus();
    }
  }, [focusPhase]);

  const save = (index: number, result: Result, guess: string | null): void => {
    if (player !== null && now !== null && today !== null && dayIndex !== null) {
      setPlayer(withResult(player, { dayIndex, guess, index, now: Date.now(), result, today }));
    }
  };

  const answer = (index: number, result: Result, guess: string): void => {
    save(index, result, guess);
    setRevealed(index);
    const title = decodeReveal(day?.puzzles[index]?.reveal ?? "");
    setAnnouncement(`${revealStatus(result)}. Правильный ответ: ${title}`);
    if (result === "skip") {
      mascotReact("kotoryb", "step");
    } else {
      mascotReact("kotoryb", result === "lose" ? "bad" : "good");
    }
  };

  const guess = async (index: number, text: string): Promise<void> => {
    const accepted = await isAccepted(text, day?.puzzles[index]?.accept ?? []);
    answer(index, accepted ? "win" : "lose", text);
  };

  const change = (index: number, result: Result): void => {
    save(index, result, null);
    setAnnouncement(revealStatus(result));
  };

  const pickScenario = (scenario: Scenario): void => {
    if (today !== null && now !== null) {
      setRevealed(null);
      setCelebrate(false);
      setPlayer(scenarioPlayer(scenario, today, now));
      setAnnouncement("Сценарий переключён");
      window.scrollTo({ top: 0 });
    }
  };

  let body: ReactNode = query.isError ? (
    <p className="pb-body" role="status">
      Не удалось загрузить этот день. Обновите страницу.
    </p>
  ) : (
    <Loader label="Загрузка…" />
  );
  let footer: ReactNode;
  let overlay: ReactNode = null;

  if (ready && record !== null && onboarding !== null) {
    const puzzle = day.puzzles[revealed ?? open];
    const result = revealed === null ? null : (record.results[revealed] ?? null);
    if (phase === "intro") {
      ({ body, footer } = tutorial);
    } else if (revealed !== null && puzzle !== undefined && result !== null) {
      body = (
        <RevealPanel
          puzzle={puzzle}
          index={revealed}
          results={record.results}
          result={result}
          onClaim={() => {
            change(revealed, "half");
          }}
          onUnclaim={() => {
            change(revealed, "lose");
          }}
        />
      );
      footer = (
        <Button
          fullWidth
          onClick={() => {
            setRevealed(null);
            setAnnouncement("");
            setCelebrate(open === -1 && pointsOf(record.results) >= GREAT_SCORE);
          }}
        >
          {open === -1 ? "К итогам" : "Дальше"}
        </Button>
      );
    } else if (puzzle === undefined) {
      overlay = celebrate ? <Confetti /> : null;
      body = (
        <EndPanel
          day={day}
          dayIndex={dayIndex}
          isToday={dayIndex === today}
          record={record}
          userName={player.user?.name ?? null}
          stats={computeStats(player, today)}
          promptDays={shouldShowSignInPrompt(onboarding) ? onboarding.playedDays : null}
          now={now}
          onSignIn={() => {
            setAccountOpen(true);
          }}
          onLater={() => {
            setPlayer({ ...player, snoozedAt: Date.now() });
          }}
          onAnnounce={setAnnouncement}
        />
      );
    } else {
      body = (
        <PuzzlePanel
          key={open}
          puzzle={puzzle}
          index={open}
          results={record.results}
          onGuess={(text) => {
            void guess(open, text);
          }}
        />
      );
      footer = (
        <div className="kr-actions">
          <Button type="submit" form={GUESS_FORM_ID} fullWidth>
            Угадать
          </Button>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              answer(open, "skip", "");
            }}
          >
            Пропустить
          </Button>
        </div>
      );
    }
  }

  let subtitle: string | null = null;
  if (dayIndex !== null) {
    subtitle = `День ${String(dayIndex)} · ${formatDay(dayIndex)}${dayIndex === today ? "" : " · архив"}`;
  }

  return (
    <div className="pb-root">
      <GameScreen
        title="Которыб"
        color="var(--pb-game-kotoryb)"
        illustration={hook}
        mascot={<Mascot game="kotoryb" idle={hook} />}
        subtitle={subtitle}
        header={
          <KotorybHeader
            player={player}
            setPlayer={setPlayer}
            open={accountOpen}
            onOpenChange={setAccountOpen}
            onRules={() => {
              setRulesOpen(true);
            }}
          />
        }
        footer={footer}
        overlay={overlay}
      >
        <div ref={panel} className="kr-panel" tabIndex={-1}>
          {body}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {phase === "intro" ? tutorial.status : announcement}
        </p>
      </GameScreen>
      <ScenarioBar onPick={pickScenario} />
      <RulesDialog
        open={rulesOpen}
        onClose={() => {
          setRulesOpen(false);
        }}
        total={day?.puzzles.length ?? 0}
      />
    </div>
  );
}
