import akrosstihBad from "@/assets/mascots/akrosstih-bad.webp";
import akrosstihGood from "@/assets/mascots/akrosstih-good.webp";
import anagrammaBad from "@/assets/mascots/anagramma-bad.webp";
import anagrammaGood from "@/assets/mascots/anagramma-good.webp";
import battleshipsBad from "@/assets/mascots/battleships-bad.webp";
import battleshipsGood from "@/assets/mascots/battleships-good.webp";
import krugozorBad from "@/assets/mascots/krugozor-bad.webp";
import krugozorGood from "@/assets/mascots/krugozor-good.webp";
import kudaLetimBad from "@/assets/mascots/kuda-letim-bad.webp";
import kudaLetimGood from "@/assets/mascots/kuda-letim-good.webp";
import trainTracksBad from "@/assets/mascots/train-tracks-bad.webp";
import trainTracksGood from "@/assets/mascots/train-tracks-good.webp";
import kotorybGood from "@/design-system/reading-room/assets/kotoryb-correct.webp";
import kotorybBad from "@/design-system/reading-room/assets/kotoryb-wrong.webp";

/** The reaction poses of a game's mascot; its calm pose is the game's own illustration. */
export interface MascotPoses {
  /** Pose for a right answer. */
  good: string;
  /** Pose for a wrong answer. */
  bad: string;
}

const POSES = new Map<string, MascotPoses>(
  Object.entries({
    akrosstih: { bad: akrosstihBad, good: akrosstihGood },
    anagramma: { bad: anagrammaBad, good: anagrammaGood },
    "anagram-daily": { bad: anagrammaBad, good: anagrammaGood },
    battleships: { bad: battleshipsBad, good: battleshipsGood },
    kotoryb: { bad: kotorybBad, good: kotorybGood },
    krugozor: { bad: krugozorBad, good: krugozorGood },
    "kuda-letim": { bad: kudaLetimBad, good: kudaLetimGood },
    "train-tracks": { bad: trainTracksBad, good: trainTracksGood },
  }),
);

/**
 * Finds the reaction poses of a game's mascot.
 *
 * @param game - Game id, as on the hub.
 * @returns The poses, or null when the mascot only has its calm pose.
 */
export function mascotPoses(game: string): MascotPoses | null {
  return POSES.get(game) ?? null;
}
