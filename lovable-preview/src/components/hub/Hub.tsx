import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";

import { AccountControl } from "@/components/game/AccountControl";
import { ScenarioBar } from "@/components/game/ScenarioBar";
import { SignInPrompt } from "@/components/game/SignInPrompt";
import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { usePlayer } from "@/hooks/use-player";
import { currentDay } from "@/lib/game/calendar";
import { computeStats, scenarioPlayer } from "@/lib/game/player";
import { emptyProgress, loadProgress } from "@/lib/games/progress";
import { HUB_GAMES, LIVE_SITE } from "@/lib/hub/games";
import { completedToday, hubShareText } from "@/lib/hub/share";
import { shouldShowSignInPrompt } from "@/lib/onboarding";

import { GameCard } from "./GameCard";

const FULL_DATE = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  weekday: "long",
  year: "numeric",
});

/**
 * The hub: every daily game as a card, the player's progress and the invitation to sign in.
 *
 * @returns The hub page.
 */
export function Hub(): ReactElement {
  const { player, now, setPlayer } = usePlayer();
  const [accountOpen, setAccountOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState<string | null>(null);
  const [progress, setProgress] = useState(emptyProgress);
  const ready = player !== null && now !== null;

  useEffect(() => {
    const refresh = (): void => {
      setProgress(loadProgress());
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return (): void => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const today = now === null ? null : currentDay(now);

  const completed = player === null || now === null ? [] : completedToday(player, progress, now);

  const share = async (): Promise<void> => {
    if (player === null || now === null) {
      return;
    }
    const text = hubShareText(completedToday(player, loadProgress(), now));
    if (text === "") {
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Результаты скопированы.");
    } catch {
      setFallback(text);
    }
  };

  return (
    <div className="pb-root">
      <div className="kr-hub">
        <a className="kr-skip" href="#main">
          К играм
        </a>
        <header className="kr-hub__top">
          <div className="kr-answer">
            <h1 className="pb-title">Игры дня</h1>
            <p className="pb-body pb-muted">{now === null ? "\u00A0" : FULL_DATE.format(now)}</p>
          </div>
          <AccountControl
            player={player}
            setPlayer={setPlayer}
            open={accountOpen}
            onOpenChange={setAccountOpen}
          />
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          <p className="pb-body kr-lead">
            Новые головоломки каждый день!{"\u00A0"}
            <br />
            Играйте без регистрации или создайте аккаунт, чтобы отслеживать статистику и сохранять
            прогресс на всех устройствах.
          </p>
          {ready &&
          shouldShowSignInPrompt({
            now,
            playedDays: player.playedDates.length,
            rulesSeen: player.rulesSeen,
            signedIn: player.user !== null,
            snoozedAt: player.snoozedAt,
          }) ? (
            <SignInPrompt
              days={player.playedDates.length}
              onSignIn={() => {
                setAccountOpen(true);
              }}
              onLater={() => {
                setPlayer({ ...player, snoozedAt: Date.now() });
              }}
            />
          ) : null}
          {ready && today !== null ? (
            <ul className="kr-hub__grid">
              {HUB_GAMES.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  player={player}
                  progress={progress}
                  stats={computeStats(player, today)}
                  now={now}
                />
              ))}
            </ul>
          ) : (
            <Loader label="Загрузка…" />
          )}
          <div className="kr-answer">
            <div className="kr-row">
              <Button
                variant="secondary"
                className="kr-solid"
                disabled={completed.length === 0}
                onClick={() => {
                  void share();
                }}
              >
                Поделиться
              </Button>
            </div>
            <p className="pb-body" role="status">
              {message}
            </p>
            {fallback === null ? null : (
              <div className="kr-field">
                <label className="pb-caption" htmlFor="hub-share-text">
                  Скопируйте результаты вручную
                </label>
                <textarea
                  id="hub-share-text"
                  className="kr-input kr-input--area"
                  readOnly
                  rows={4}
                  value={fallback}
                />
              </div>
            )}
          </div>
          <p className="pb-body">
            <Link className="kr-link" to="/inspirations">
              Игры других авторов, которые меня вдохновляют
            </Link>
          </p>
        </main>
        <footer className="kr-hub__foot pb-body">
          <span>Сделал</span>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/me/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Амаль Имангулов<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href="https://t.me/researchfromt"
            target="_blank"
            rel="noopener noreferrer"
          >
            Татьяна Придченко<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href="https://github.com/ImangulovA"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/privacy/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Конфиденциальность<span className="sr-only"> (в новой вкладке)</span>
          </a>
        </footer>
      </div>
      <ScenarioBar
        onPick={(scenario) => {
          if (today !== null && now !== null) {
            setPlayer(scenarioPlayer(scenario, today, now));
            window.scrollTo({ top: 0 });
          }
        }}
      />
    </div>
  );
}
