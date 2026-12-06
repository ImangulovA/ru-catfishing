import type { ReactElement } from "react";

/**
 * Loading indicator of a page: a hamster running in a wheel, with the status in words.
 *
 * @param props - The words to show and announce.
 * @returns The indicator.
 */
export function Loader(props: { label: string }): ReactElement {
  return (
    <div className="kr-loader" role="status">
      <div className="kr-loader__scene" aria-hidden="true">
        <div className="kr-ham-wheel" />
        <div className="kr-ham">
          <div className="kr-ham__body">
            <div className="kr-ham__head">
              <div className="kr-ham__ear" />
              <div className="kr-ham__eye" />
              <div className="kr-ham__nose" />
            </div>
            <div className="kr-ham__limb kr-ham__limb--fr" />
            <div className="kr-ham__limb kr-ham__limb--fl" />
            <div className="kr-ham__limb kr-ham__limb--br" />
            <div className="kr-ham__limb kr-ham__limb--bl" />
            <div className="kr-ham__tail" />
          </div>
        </div>
        <div className="kr-ham-spoke" />
      </div>
      <p className="pb-body">{props.label}</p>
    </div>
  );
}
