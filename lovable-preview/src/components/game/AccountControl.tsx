import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { IconAccount } from "@/design-system/reading-room/Icons";
import type { Player } from "@/lib/game/player";

import { AccountDialog } from "./GameDialogs";

export interface AccountControlProps {
  /** Saved player, or null until this browser's storage has been read. */
  player: Player | null;
  /** Replaces the player and saves it. */
  setPlayer: (next: Player) => void;
  /** Whether the sign-in window is open. */
  open: boolean;
  /** Opens or closes the sign-in window. */
  onOpenChange: (open: boolean) => void;
}

/**
 * The account button of every header, with its sign-in window.
 *
 * @param props - Player state and the window state.
 * @returns The button and its window.
 */
export function AccountControl(props: AccountControlProps): ReactElement {
  const { player, setPlayer, open, onOpenChange } = props;
  const [announcement, setAnnouncement] = useState("");
  const user = player?.user ?? null;
  return (
    <>
      <Button
        variant="icon"
        aria-label={user === null ? "Войти" : "Аккаунт"}
        onClick={() => {
          onOpenChange(true);
        }}
      >
        {user === null ? (
          <IconAccount />
        ) : (
          <span className="kr-avatar" aria-hidden="true">
            {user.name.charAt(0).toUpperCase()}
          </span>
        )}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
      {player === null ? null : (
        <AccountDialog
          open={open}
          onClose={() => {
            onOpenChange(false);
          }}
          user={user}
          onSignIn={(next) => {
            setPlayer({ ...player, user: next });
            onOpenChange(false);
            setAnnouncement(`Вы вошли как ${next.name}`);
          }}
          onSignOut={() => {
            setPlayer({ ...player, user: null });
            onOpenChange(false);
            setAnnouncement("Вы вышли из аккаунта");
          }}
        />
      )}
    </>
  );
}
