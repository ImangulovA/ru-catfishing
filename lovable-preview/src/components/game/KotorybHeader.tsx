import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import {
  IconBack,
  IconCalendar,
  IconRules,
  IconStats,
  IconTrophy,
} from "@/design-system/reading-room/Icons";

import { AccountControl } from "./AccountControl";
import type { AccountControlProps } from "./AccountControl";

export interface KotorybHeaderProps extends AccountControlProps {
  /** Opens the rules; only the game itself has this button. */
  onRules?: () => void;
}

/**
 * Header of every Которыб page: back to all games, then rules, table of the day, statistics, archive and account.
 *
 * @param props - Account state and the optional rules handler.
 * @returns The header.
 */
export function KotorybHeader(props: KotorybHeaderProps): ReactElement {
  const { onRules, ...account } = props;
  return (
    <header className="pb-header">
      <div className="pb-header__inner">
        <Link className="pb-btn pb-btn--ghost" to="/">
          <IconBack />
          Все игры
        </Link>
        <nav className="pb-header__actions" aria-label="Которыб">
          {onRules === undefined ? null : (
            <Button variant="icon" aria-label="Правила" onClick={onRules}>
              <IconRules />
            </Button>
          )}
          <Link
            className="pb-btn pb-btn--icon kr-navlink"
            to="/kotoryb/results"
            aria-label="Таблица дня"
          >
            <IconTrophy />
          </Link>
          <Link
            className="pb-btn pb-btn--icon kr-navlink"
            to="/kotoryb/stats"
            aria-label="Статистика"
          >
            <IconStats />
          </Link>
          <Link className="pb-btn pb-btn--icon kr-navlink" to="/kotoryb/archive" aria-label="Архив">
            <IconCalendar />
          </Link>
          <AccountControl {...account} />
        </nav>
      </div>
    </header>
  );
}
