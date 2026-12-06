import type { ReactElement, ReactNode } from "react";

import { cssVars } from "./css-vars";

export interface GameScreenProps {
  /** Screen title. */
  title: string;
  /** Line under the title, such as the day and its date. */
  subtitle: string | null;
  /** Pastel of the game, a `--pb-game-*` token reference. */
  color: string;
  /** Clay illustration of the game. */
  illustration: string;
  /** The game's mascot; replaces the plain illustration when given. */
  mascot?: ReactNode;
  /** Label of the link that skips to the game. */
  skipLabel?: string;
  /** The game's header, painted in the game's pastel. */
  header: ReactNode;
  /** Sticky bottom actions. */
  footer?: ReactNode;
  /** Decorative layer above the screen, such as confetti. */
  overlay?: ReactNode;
  /** Game content. */
  children: ReactNode;
}

/**
 * A game screen: painted in the game's pastel with its header; one column on a phone, split on wide screens.
 *
 * @param props - Screen props.
 * @returns The screen.
 */
export function GameScreen(props: GameScreenProps): ReactElement {
  const {
    title,
    subtitle,
    color,
    illustration,
    mascot,
    skipLabel = "К игре",
    header,
    footer,
    overlay,
    children,
  } = props;
  return (
    <div className="pb-game pb-game--page pb-grain" style={cssVars({ "--pb-game": color })}>
      <a className="kr-skip" href="#main">
        {skipLabel}
      </a>
      {overlay}
      {header}
      <main id="main" className="kr-main" tabIndex={-1}>
        <div className="pb-game__main">
          <div className="pb-game__hero">
            <div className="kr-hero__text">
              <h1 className="pb-title">{title}</h1>
              {subtitle === null ? null : <p className="pb-body pb-muted">{subtitle}</p>}
            </div>
            {mascot ?? (
              <img
                className="pb-illustration pb-illustration--sway"
                src={illustration}
                alt=""
                width={120}
                height={120}
                fetchPriority="high"
              />
            )}
          </div>
          <div className="pb-game__body">{children}</div>
        </div>
        {footer === undefined ? null : <div className="pb-game__footer">{footer}</div>}
      </main>
    </div>
  );
}
