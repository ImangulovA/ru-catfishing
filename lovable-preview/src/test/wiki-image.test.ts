import { describe, expect, it } from "vitest";

import { wikiAboutOf, wikiImageOf } from "@/lib/game/wiki-image";

describe("Wikipedia picture of an answer", () => {
  it("takes the lead picture of the article", () => {
    const summary = {
      thumbnail: { height: 440, source: "https://upload.wikimedia.org/a.jpg", width: 330 },
    };

    expect(wikiImageOf(summary)).toEqual({
      height: 440,
      source: "https://upload.wikimedia.org/a.jpg",
      width: 330,
    });
  });

  it("shows no picture when the article has none", () => {
    expect(wikiImageOf({})).toBeNull();
  });
});

describe("Short text about an answer", () => {
  it("drops stress marks and bracketed asides, keeps two sentences", () => {
    const about = wikiAboutOf({
      description: "город в Германии",
      extract:
        "Мю\u0301нхен (нем. München) — город на реке Изар на юге Германии[1]. Третий по населению город страны. Здесь проходит Октоберфест.",
    });

    expect(about).toEqual({
      text: "Мюнхен — город на реке Изар на юге Германии. Третий по населению город страны.",
      what: "Город в Германии",
    });
  });

  it("keeps one sentence when two would be too long to read at a glance", () => {
    const long = `Это ${"очень ".repeat(60)}длинное предложение.`;

    expect(wikiAboutOf({ extract: `${long} А это второе.` })?.text).toBe(long);
  });

  it("shows nothing when Wikipedia says nothing", () => {
    expect(wikiAboutOf({})).toBeNull();
  });
});
