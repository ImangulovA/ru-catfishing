import type { ButtonHTMLAttributes, ReactElement } from "react";

import { cx } from "./cx";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Primary = orange pill; secondary = outlined pill; ghost = text; icon = 44px square that needs aria-label. */
  variant?: "primary" | "secondary" | "ghost" | "icon";
  /** Stretch to the container width. */
  fullWidth?: boolean;
}

/**
 * Pill button of the «Сливочный плюш» system.
 *
 * @param props - Button props.
 * @returns The button.
 */
export function Button(props: ButtonProps): ReactElement {
  const { variant = "primary", fullWidth = false, className, type = "button", ...rest } = props;
  return (
    <button
      type={type}
      className={cx("pb-btn", `pb-btn--${variant}`, fullWidth && "pb-btn--full", className)}
      {...rest}
    />
  );
}
