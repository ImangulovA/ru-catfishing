import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Archive } from "@/components/games/Archive";
import { Loader } from "@/components/games/Loader";
import { Mascot } from "@/components/games/Mascot";
import { EN_TUTORIAL, RU_TUTORIAL, useTutorial } from "@/components/games/Tutorial";
import type { TutorialWords } from "@/components/games/Tutorial";
import { daysWord } from "@/components/game/SignInPrompt";
import { Button } from "@/design-system/reading-room/Button";
import { GameScreen } from "@/design-system/reading-room/GameScreen";
import { IconBack, IconCalendar, IconRules } from "@/design-system/reading-room/Icons";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { lessonOf } from "@/lib/games/lessons";
import { mascotReact } from "@/lib/games/mascot-store";
import { entryOf, loadProgress, streakOf } from "@/lib/games/progress";
import type { HubGame } from "@/lib/hub/games";

/** Words of the shell, so an English game gets an English shell. */
export interface ShellWords {
  /** Language tag of the game. */
  lang: string;
  /** Back link. */
  back: string;
  /** Rules button and dialog title. */
  rules: string;
  /** One line under the dialog title. */
  rulesNote: string;
  /** Start button of the first-visit screen. */
  play: string;
  /** Word before the day number. */
  day: string;
  /** Shown while the day loads. */
  loading: string;
  /** Skip link. */
  skip: string;
  /** Title of the preview-only block. */
  previewTitle: string;
  /** Explanation of the preview-only block. */
  previewNote: string;
  /** Button that forgets today's progress. */
  restart: string;
  /** Link to the day before. */
  previous: string;
  /** Link to the day after. */
  following: string;
  /** Name of the archive: the header button and the dialog title. */
  archive: string;
  /** Accessible note of a finished day in the archive. */
  archiveDone: string;
  /** Accessible note of a started day in the archive. */
  archiveStarted: string;
  /** The streak line of a finished day. */
  streak: (days: number) => string;
  /** Button in the rules that starts the lesson again. */
  replay: string;
  /** Words of the interactive lesson. */
  tutorial: TutorialWords;
}

/** Russian words of the shell. */
export const RU_WORDS: ShellWords = {
  back: "Все игры",
  day: "День",
  lang: "ru",
  loading: "Загрузка…",
  play: "Играть",
  previewNote:
    "Этого блока в игре не будет: он нужен, чтобы пройти день заново при просмотре прототипа.",
  previewTitle: "Для просмотра",
  archive: "Архив",
  archiveDone: "пройден",
  archiveStarted: "начат",
  following: "Следующий день →",
  previous: "← Предыдущий день",
  streak: (days) => `Серия: ${String(days)} ${daysWord(days)}`,
  replay: "Пройти обучение ещё раз",
  restart: "Начать этот день заново",
  tutorial: RU_TUTORIAL,
  rules: "Как играть",
  rulesNote: "Одна игра в день.",
  skip: "К игре",
};

/** English words of the shell. */
export const EN_WORDS: ShellWords = {
  back: "All games",
  day: "Day",
  lang: "en",
  loading: "Loading…",
  play: "Play",
  previewNote:
    "This block is not part of the game: it replays the day while reviewing the prototype.",
  previewTitle: "For review",
  archive: "Archive",
  archiveDone: "finished",
  archiveStarted: "started",
  following: "Next day →",
  previous: "← Previous day",
  streak: (days) => `Streak: ${String(days)}`,
  replay: "Take the tutorial again",
  restart: "Restart this day",
  tutorial: EN_TUTORIAL,
  rules: "How to play",
  rulesNote: "One game a day.",
  skip: "Skip to the game",
};

export interface GameShellProps {
  /** The game, as listed on the hub. */
  game: HubGame;
  /** Words of the shell. */
  words?: ShellWords;
  /** Today's day index, or null until known. */
  day: number | null;
  /** Whether the saved progress has been read and the day's data loaded. */
  ready: boolean;
  /** Whether the player has seen the rules. */
  rulesSeen: boolean;
  /** Marks the rules as seen. */
  onDismissRules: () => void;
  /** Forgets today's progress. */
  onReset: () => void;
  /** The rules, shown on the first visit and in the dialog. */
  rules: ReactNode;
  /** Name of the current step; focus moves to the game when it changes. */
  phase: string;
  /** Text for screen readers when something happens. */
  announcement: string;
  /** Sticky bottom actions of the current step. */
  footer?: ReactNode;
  /** Decorative layer, such as confetti. */
  overlay?: ReactNode;
  /** The game itself. */
  children: ReactNode;
}

/**
 * The frame every game prototype shares: header, title with illustration, first-visit rules, sticky actions,
 * live announcements and the preview-only restart block.
 *
 * @param props - Shell props.
 * @returns The game page.
 */
export function GameShell(props: GameShellProps): ReactElement {
  const {
    game,
    words = RU_WORDS,
    day,
    ready,
    rulesSeen,
    onDismissRules,
    onReset,
    rules,
    phase,
    announcement,
  } = props;
  const [rulesOpen, setRulesOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const lastPhase = useRef<string | null>(null);
  const [replay, setReplay] = useState(false);
  const intro = ready && (!rulesSeen || replay);
  const tutorial = useTutorial({
    active: intro,
    lesson: lessonOf(game.id),
    onDone: () => {
      setReplay(false);
      onDismissRules();
    },
    words: words.tutorial,
  });
  const lessonShown = intro && tutorial.body !== null;
  let shown = phase;
  if (intro) {
    shown = lessonShown ? tutorial.phase : "intro";
  }
  const playing = ready && !intro;
  const progress = ready ? loadProgress() : null;
  const today = ready ? dayIndexSince(game.anchor, Date.now()) : null;
  const dayDone =
    progress !== null && day !== null && entryOf(progress, game.id, day)?.finished === true;
  const streak = progress === null || today === null ? 0 : streakOf(progress, game.id, today);

  useEffect(() => {
    if (playing) {
      mascotReact(game.id, "hello");
    }
  }, [playing, game.id]);

  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = shown;
    if (previous !== null && previous !== shown && ready) {
      panel.current?.focus();
    }
  }, [shown, ready]);

  let subtitle: string | null = null;
  if (day !== null) {
    const date = new Intl.DateTimeFormat(words.lang, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateSince(game.anchor, day));
    subtitle = `${words.day} ${String(day)} · ${date}`;
  }

  let body: ReactNode = <Loader label={words.loading} />;
  let footer: ReactNode;
  if (lessonShown) {
    ({ body, footer } = tutorial);
  } else if (intro) {
    body = (
      <>
        <h2 className="pb-question">{words.rules}</h2>
        {rules}
      </>
    );
    footer = (
      <Button fullWidth className="kr-bubbles" onClick={onDismissRules}>
        {words.play}
      </Button>
    );
  } else if (ready) {
    body = props.children;
    ({ footer } = props);
  }

  return (
    <div className="pb-root kr-proto" lang={words.lang}>
      <GameScreen
        title={game.name}
        subtitle={subtitle}
        color={game.color}
        illustration={game.illustration}
        mascot={<Mascot game={game.id} idle={game.illustration} />}
        skipLabel={words.skip}
        header={
          <header className="pb-header">
            <div className="pb-header__inner">
              <Link className="pb-btn pb-btn--ghost" to="/">
                <IconBack />
                {words.back}
              </Link>
              <div className="pb-header__actions">
                <Button
                  variant="icon"
                  aria-label={words.archive}
                  onClick={() => {
                    setArchiveOpen(true);
                  }}
                >
                  <IconCalendar />
                </Button>
                <Button
                  variant="icon"
                  aria-label={words.rules}
                  onClick={() => {
                    setRulesOpen(true);
                  }}
                >
                  <IconRules />
                </Button>
              </div>
            </div>
          </header>
        }
        footer={footer}
        overlay={intro ? null : props.overlay}
      >
        <div ref={panel} className="kr-panel" tabIndex={-1}>
          {body}
          {playing && dayDone && streak > 0 ? (
            <p className="kr-streak">
              <span aria-hidden="true">🔥 </span>
              {words.streak(streak)}
            </p>
          ) : null}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {lessonShown ? tutorial.status : announcement}
        </p>
      </GameScreen>
      <aside className="pb-root kr-scenarios" aria-labelledby="preview-title">
        <div className="kr-scenarios__inner">
          <h2 id="preview-title" className="kr-card__title">
            {words.previewTitle}
          </h2>
          <p className="pb-body pb-muted">{words.previewNote}</p>
          <div className="kr-row">
            <Button
              variant="secondary"
              onClick={() => {
                onReset();
                window.scrollTo({ top: 0 });
              }}
            >
              {words.restart}
            </Button>
          </div>
        </div>
      </aside>
      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent className="pb-root kr-dialog" lang={words.lang}>
          <DialogHeader>
            <DialogTitle className="kr-dialog__title">{words.archive}</DialogTitle>
            <DialogDescription className="sr-only">{game.name}</DialogDescription>
          </DialogHeader>
          {progress === null || today === null || day === null || game.route === null ? null : (
            <Archive
              game={game}
              route={game.route}
              day={day}
              today={today}
              progress={progress}
              words={{
                day: words.day,
                done: words.archiveDone,
                following: words.following,
                lang: words.lang,
                previous: words.previous,
                started: words.archiveStarted,
              }}
              onPick={() => {
                setArchiveOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={rulesOpen} onOpenChange={setRulesOpen}>
        <DialogContent className="pb-root kr-dialog" lang={words.lang}>
          <DialogHeader>
            <DialogTitle className="kr-dialog__title">{words.rules}</DialogTitle>
            <DialogDescription className="pb-body pb-muted">{words.rulesNote}</DialogDescription>
          </DialogHeader>
          {rules}
          {lessonOf(game.id) === null ? null : (
            <Button
              variant="secondary"
              onClick={() => {
                setRulesOpen(false);
                setReplay(true);
              }}
            >
              {words.replay}
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
