import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";

export interface ShareButtonProps {
  /** Text to copy. */
  text: string;
  /** Button label. */
  label: string;
  /** Label after copying. */
  copied: string;
  /** Label of the fallback field. */
  manual: string;
  /** Reports the copy to screen readers. */
  onAnnounce: (text: string) => void;
}

/**
 * Copies the result of a day; when the browser refuses, shows the text to copy by hand.
 *
 * @param props - Text and labels.
 * @returns The button and, if needed, the fallback field.
 */
export function ShareButton(props: ShareButtonProps): ReactElement {
  const { text, label, copied, manual, onAnnounce } = props;
  const [done, setDone] = useState(false);
  const [fallback, setFallback] = useState(false);

  const share = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      onAnnounce(copied);
    } catch {
      setFallback(true);
    }
  };

  return (
    <>
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          onClick={() => {
            void share();
          }}
        >
          {done ? copied : label}
        </Button>
      </div>
      {fallback ? (
        <div className="kr-field">
          <label className="pb-caption" htmlFor="share-text">
            {manual}
          </label>
          <textarea
            id="share-text"
            className="kr-input kr-input--area"
            readOnly
            rows={4}
            value={text}
          />
        </div>
      ) : null}
    </>
  );
}
