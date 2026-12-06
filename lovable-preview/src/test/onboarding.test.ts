import { describe, expect, it } from "vitest";

import day271 from "../../public/days/day271.json";
import { isAccepted } from "@/lib/game/answer";
import {
  shouldShowRules,
  shouldShowSignInPrompt,
  SIGN_IN_PROMPT_SNOOZE_MS,
} from "@/lib/onboarding";

const NOW = 1_800_000_000_000;
const newcomer = { now: NOW, playedDays: 0, rulesSeen: false, signedIn: false, snoozedAt: null };

describe("«Как играть»", () => {
  it("opens by itself for a newcomer", () => {
    expect(shouldShowRules(newcomer)).toBe(true);
  });

  it("does not open again once seen", () => {
    expect(shouldShowRules({ ...newcomer, rulesSeen: true })).toBe(false);
  });
});

describe("sign-in invitation", () => {
  it("is hidden from new players on days one and two", () => {
    expect(shouldShowSignInPrompt({ ...newcomer, playedDays: 1 })).toBe(false);
    expect(shouldShowSignInPrompt({ ...newcomer, playedDays: 2 })).toBe(false);
  });

  it("appears from the third played day", () => {
    expect(shouldShowSignInPrompt({ ...newcomer, playedDays: 3 })).toBe(true);
  });

  it("never shows to a signed-in player", () => {
    expect(shouldShowSignInPrompt({ ...newcomer, playedDays: 10, signedIn: true })).toBe(false);
  });

  it("stays hidden for 7 days after «Позже»", () => {
    const snoozed = { ...newcomer, playedDays: 5, snoozedAt: NOW };
    expect(shouldShowSignInPrompt({ ...snoozed, now: NOW + SIGN_IN_PROMPT_SNOOZE_MS - 1 })).toBe(
      false,
    );
    expect(shouldShowSignInPrompt({ ...snoozed, now: NOW + SIGN_IN_PROMPT_SNOOZE_MS })).toBe(true);
  });
});

describe("answer check", () => {
  it("accepts the real answer of the first article whatever the case, and rejects another city", async () => {
    const accept = day271.puzzles[0]?.accept ?? [];
    await expect(isAccepted("  саяногорск ", accept)).resolves.toBe(true);
    await expect(isAccepted("Красноярск", accept)).resolves.toBe(false);
  });
});
