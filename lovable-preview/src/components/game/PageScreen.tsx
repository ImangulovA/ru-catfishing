import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { cssVars } from "@/design-system/reading-room/css-vars";
import type { PlayerStore } from "@/hooks/use-player";
import { currentDay } from "@/lib/game/calendar";
import { scenarioPlayer } from "@/lib/game/player";

import { KotorybHeader } from "./KotorybHeader";
import { ScenarioBar } from "./ScenarioBar";

export interface PageScreenProps {
  /** Page heading. */
  title: string;
  /** The player and the clock. */
  store: PlayerStore;
  /** Page content. */
  children: ReactNode;
}

/**
 * A Которыб page next to the game (archive, table of the day, statistics): same pastel and header, one column.
 *
 * @param props - Heading, player state and content.
 * @returns The page.
 */
export function PageScreen(props: PageScreenProps): ReactElement {
  const { title, store, children } = props;
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <div className="pb-root">
      <div
        className="pb-game pb-game--page pb-grain"
        style={cssVars({ "--pb-game": "var(--pb-game-kotoryb)" })}
      >
        <a className="kr-skip" href="#main">
          К содержанию
        </a>
        <KotorybHeader
          player={store.player}
          setPlayer={store.setPlayer}
          open={accountOpen}
          onOpenChange={setAccountOpen}
        />
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">Которыб</p>
              <h1 className="pb-title">{title}</h1>
            </div>
            <Link className="pb-btn pb-btn--secondary kr-solid" to="/kotoryb">
              К сегодняшней игре
            </Link>
          </div>
          {children}
        </main>
      </div>
      <ScenarioBar
        onPick={(scenario) => {
          if (store.now !== null) {
            store.setPlayer(scenarioPlayer(scenario, currentDay(store.now), store.now));
            window.scrollTo({ top: 0 });
          }
        }}
      />
    </div>
  );
}

/**
 * Placeholder shown until the browser has read the saved progress.
 *
 * @returns The loading line.
 */
export function PageLoading(): ReactElement {
  return <Loader label="Загрузка…" />;
}
