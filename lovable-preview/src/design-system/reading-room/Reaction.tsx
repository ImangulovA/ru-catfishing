import type { ReactElement } from "react";

import correct from "./assets/kotoryb-correct.webp";
import wrong from "./assets/kotoryb-wrong.webp";
import { cx } from "./cx";

export interface ReactionProps {
  /** Whether the cat got its fish. */
  good: boolean;
  /** Result in words; colour and picture never carry it alone. */
  label: string;
}

/**
 * Которыб answer reaction: the clay scene plus the result in words.
 *
 * @param props - Reaction props.
 * @returns The reaction.
 */
export function Reaction(props: ReactionProps): ReactElement {
  const { good, label } = props;
  return (
    <div className="pb-kotoryb-reaction">
      <img
        className={cx(
          "pb-illustration",
          good ? "pb-illustration--celebrate" : "pb-illustration--escape",
        )}
        src={good ? correct : wrong}
        alt=""
        width={120}
        height={120}
      />
      <p className={cx("pb-status pb-status--lg", good ? "pb-status--ok" : "pb-status--bad")}>
        <span className="pb-status__dot" aria-hidden="true" />
        {label}
      </p>
    </div>
  );
}
