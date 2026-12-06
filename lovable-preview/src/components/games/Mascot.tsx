import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { createPortal } from "react-dom";

import { Confetti } from "@/design-system/reading-room/Confetti";
import { mascotHush, useCheers, useMascotSpeech } from "@/lib/games/mascot-store";
import { mascotPoses } from "@/lib/hub/mascots";

const SPEECH_MS = 1600;
const CHEER_PIECES = 36;

function Cheer(): ReactElement | null {
  const cheers = useCheers();
  const [seen] = useState(cheers);
  if (cheers === seen) {
    return null;
  }
  return createPortal(
    <div className="kr-cheer">
      <Confetti key={cheers} pieces={CHEER_PIECES} />
    </div>,
    document.body,
  );
}

export interface MascotProps {
  /** Game id, as on the hub. */
  game: string;
  /** The mascot's calm pose: the game's own illustration. */
  idle: string;
}

/**
 * A game's mascot: it reacts to what happens with a pose and never speaks.
 *
 * @param props - Mascot props.
 * @returns The mascot.
 */
export function Mascot(props: MascotProps): ReactElement {
  const { game, idle } = props;
  const speech = useMascotSpeech();
  const poses = mascotPoses(game);
  const fading = speech !== null;
  const id = speech?.id ?? 0;

  useEffect(() => {
    const timer = fading ? window.setTimeout(mascotHush, SPEECH_MS) : null;
    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [fading, id]);

  useEffect(() => mascotHush, []);

  const mood = speech?.mood ?? "idle";
  let picture = idle;
  if (poses !== null && mood !== "idle") {
    picture = mood === "good" ? poses.good : poses.bad;
  }

  return (
    <div className="kr-mascot" data-mood={mood}>
      <Cheer />
      <img
        key={picture}
        className="pb-illustration pb-illustration--float kr-mascot__img"
        src={picture}
        alt=""
        width={120}
        height={120}
        fetchPriority="high"
      />
    </div>
  );
}
