const HOURS_PER_DAY = 24;
const MS_PER_HOUR = 3_600_000;
const SNOOZE_DAYS = 7;

/** Played days a signed-out player needs before the sign-in invitation appears. */
export const SIGN_IN_PROMPT_MIN_DAYS = 3;
/** How long «Позже» hides the sign-in invitation. */
export const SIGN_IN_PROMPT_SNOOZE_MS = SNOOZE_DAYS * HOURS_PER_DAY * MS_PER_HOUR;

export interface OnboardingInput {
  /** Whether the player is signed in. */
  signedIn: boolean;
  /** Whether the player has already been through the «Как играть» screen. */
  rulesSeen: boolean;
  /** Distinct calendar days with any play, today included. */
  playedDays: number;
  /** When the player pressed «Позже», in ms since epoch, or null. */
  snoozedAt: number | null;
  /** Current time in ms since epoch. */
  now: number;
}

/**
 * «Как играть» opens by itself once, on a newcomer's first visit; later only the Rules button opens it.
 *
 * @param input - The player's onboarding state.
 * @returns Whether to open the rules screen automatically.
 */
export function shouldShowRules(input: OnboardingInput): boolean {
  return !input.rulesSeen && input.playedDays === 0;
}

/**
 * The sign-in invitation is hidden from newcomers: it appears from the third played day, only while signed out,
 * and stays hidden for a week after «Позже».
 *
 * @param input - The player's onboarding state.
 * @returns Whether to show the sign-in invitation.
 */
export function shouldShowSignInPrompt(input: OnboardingInput): boolean {
  if (input.signedIn || input.playedDays < SIGN_IN_PROMPT_MIN_DAYS) {
    return false;
  }
  return input.snoozedAt === null || input.now - input.snoozedAt >= SIGN_IN_PROMPT_SNOOZE_MS;
}
