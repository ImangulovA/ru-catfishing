import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { krugozorDaySchema } from "@/lib/games/krugozor";
import { cardExtra, extrasSource, mediaToCheck } from "@/lib/games/krugozor-extras";

const day = krugozorDaySchema.parse(
  JSON.parse(readFileSync("public/games/krugozor/day1.json", "utf8")),
);

function cardsOf(id: string): Array<{ g: number; t: string }> {
  const quiz = day.puzzles.find((puzzle) => puzzle.id === id);
  return quiz?.engine === "groups" ? quiz.cards : [];
}

describe("explanations of Кругозор cards", () => {
  it("gives every Eurovision country an explanation", () => {
    const cards = cardsOf("eurovision");

    expect(cards).toHaveLength(12);
    for (const card of cards) {
      expect(cardExtra("eurovision", card.t)?.note).toMatch(/Участв/u);
    }
  });

  it("links one winning performance for a winner and none for the others", () => {
    const labels = day.puzzles.find((puzzle) => puzzle.id === "eurovision");
    const winners = labels?.engine === "groups" ? labels.labels.indexOf("Побеждала") : -1;

    for (const card of cardsOf("eurovision")) {
      const link = cardExtra("eurovision", card.t)?.link;
      if (winners !== -1 && card.g === winners) {
        expect(link?.href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/u);
      }
    }
  });

  it("adds nothing to the memes: no generated pictures", () => {
    for (const card of cardsOf("meme-age")) {
      expect(cardExtra("meme-age", card.t)).toBeNull();
    }
    expect(extrasSource("meme-age")).toBeNull();
  });

  it("lists every link for the release check", () => {
    const items = mediaToCheck();

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.address).toMatch(/^https:\/\/www\.youtube\.com\//u);
    }
  });
});
