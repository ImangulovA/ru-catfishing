import type { ReactElement } from "react";

const STROKE = 1.6;

interface IconProps {
  size?: number;
}

function Icon({
  size = 22,
  children,
}: IconProps & { children: ReactElement | Array<ReactElement> }): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/**
 * Back chevron.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconBack(props: IconProps): ReactElement {
  return (
    <Icon size={props.size ?? 18}>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  );
}

/**
 * Rules: a question mark in a circle.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconRules(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

/**
 * Statistics: three bars.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconStats(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <path d="M5 20V11M12 20V5M19 20v-6" />
    </Icon>
  );
}

/**
 * Account: a person.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconAccount(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.200 1.900 7 5.500" />
    </Icon>
  );
}

/**
 * Table of the day: a trophy cup.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconTrophy(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" />
      <path d="M12 13v4M8.5 20h7" />
    </Icon>
  );
}

/**
 * Archive: a calendar.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconCalendar(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.500v4M15.5 3.500v4" />
    </Icon>
  );
}
