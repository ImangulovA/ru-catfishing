import { useState } from "react";
import type { SubmitEvent, ReactElement } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/design-system/reading-room/Button";
import type { Player } from "@/lib/game/player";

import { RulesList } from "./RulesList";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

interface DialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Closes the dialog. */
  onClose: () => void;
}

function Shell(
  props: DialogProps & { title: string; description: string; children: ReactElement },
): ReactElement {
  const { open, onClose, title, description, children } = props;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="pb-root kr-dialog">
        <DialogHeader>
          <DialogTitle className="kr-dialog__title">{title}</DialogTitle>
          <DialogDescription className="pb-body pb-muted">{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Rules of the game, opened from the header.
 *
 * @param props - Dialog state and the number of articles.
 * @returns The dialog.
 */
export function RulesDialog(props: DialogProps & { total: number }): ReactElement {
  return (
    <Shell {...props} title="Как играть" description="Одна игра в день, одна попытка на статью.">
      <RulesList total={props.total} />
    </Shell>
  );
}

function GoogleLogo(): ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function SignInForm({
  onSignIn,
}: {
  onSignIn: (user: NonNullable<Player["user"]>) => void;
}): ReactElement {
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = email.trim();
    if (EMAIL.test(value)) {
      setSentTo(value);
    } else {
      setInvalid(true);
    }
  };

  if (sentTo !== null) {
    return (
      <div className="kr-stack">
        <p className="pb-body" role="status">
          Проверьте почту: мы отправили ссылку для входа на <strong>{sentTo}</strong>. Письмо придёт
          в течение минуты. Нет письма? Загляните в «Спам». Ссылка действует 15 минут.
        </p>
        <p className="kr-demo pb-body">
          Это визуализация: письмо не отправляется. Нажмите кнопку ниже, чтобы увидеть экран после
          входа.
        </p>
        <Button
          fullWidth
          onClick={() => {
            onSignIn({ email: sentTo, name: sentTo.split("@")[0] ?? sentTo });
          }}
        >
          Открыть ссылку из письма
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setSentTo(null);
          }}
        >
          Другой адрес
        </Button>
      </div>
    );
  }

  return (
    <div className="kr-stack">
      <button
        type="button"
        className="kr-google"
        onClick={() => {
          onSignIn({ email: "tanya@example.com", name: "Таня" });
        }}
      >
        <GoogleLogo />
        Войти через Google
      </button>
      <form className="kr-field" onSubmit={send} noValidate>
        <label className="pb-caption" htmlFor="signin-email">
          Или по почте
        </label>
        <input
          id="signin-email"
          className="kr-input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="вы@example.com"
          value={email}
          aria-invalid={invalid}
          aria-describedby={invalid ? "signin-email-error" : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setInvalid(false);
          }}
        />
        {invalid ? (
          <p id="signin-email-error" className="kr-error" role="alert">
            Введите адрес почты, например вы@example.com.
          </p>
        ) : null}
        <Button type="submit" fullWidth>
          Прислать ссылку
        </Button>
      </form>
      <p className="kr-demo pb-body">
        Это визуализация: вход не настоящий, данные никуда не отправляются.
      </p>
    </div>
  );
}

export interface AccountDialogProps extends DialogProps {
  /** Signed-in player, or null. */
  user: Player["user"];
  /** Signs the player in. */
  onSignIn: (user: NonNullable<Player["user"]>) => void;
  /** Signs the player out. */
  onSignOut: () => void;
}

/**
 * Sign-in for a signed-out player, account menu for a signed-in one.
 *
 * @param props - Dialog props.
 * @returns The dialog.
 */
export function AccountDialog(props: AccountDialogProps): ReactElement {
  const { user, onSignIn, onSignOut } = props;
  if (user === null) {
    return (
      <Shell
        {...props}
        title="Войти"
        description="История и серии сохранятся на всех ваших устройствах."
      >
        <SignInForm onSignIn={onSignIn} />
      </Shell>
    );
  }
  return (
    <Shell {...props} title="Аккаунт" description={`Вы вошли как ${user.name} (${user.email}).`}>
      <div className="kr-stack">
        <p className="pb-body">Прогресс и серии сохраняются на всех ваших устройствах.</p>
        <Button variant="secondary" onClick={onSignOut}>
          Выйти
        </Button>
      </div>
    </Shell>
  );
}
