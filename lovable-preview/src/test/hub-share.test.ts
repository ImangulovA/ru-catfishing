import { describe, expect, it } from "vitest";

import { dayIndexSince } from "@/lib/game/calendar";
import { newPlayer } from "@/lib/game/player";
import { emptyProgress, withEntry } from "@/lib/games/progress";
import { hubGame } from "@/lib/hub/games";
import { completedToday, hubShareText } from "@/lib/hub/share";

const NOW = new Date(2026, 11, 6, 12).getTime();

describe("homepage sharing", () => {
  it("includes every completed game today, even without a completed Которыб", () => {
    let progress = emptyProgress();
    for (const [id, summary] of [
      ["krugozor", "6/12"],
      ["anagramma", "15/20"],
    ]) {
      if (id !== undefined && summary !== undefined) {
        const day = dayIndexSince(hubGame(id).anchor, NOW);
        progress = withEntry(progress, id, day, { finished: true, state: {}, summary });
      }
    }
    expect(completedToday(newPlayer(), progress, NOW)).toEqual([
      "🔮 Кругозор · 6/12",
      "🔤 Анаграмма дня · 15/20",
    ]);
  });

  it("excludes unfinished games and other dates", () => {
    const day = dayIndexSince(hubGame("krugozor").anchor, NOW);
    let progress = withEntry(emptyProgress(), "krugozor", day, {
      finished: false,
      state: {},
      summary: "3/12",
    });
    progress = withEntry(progress, "krugozor", day - 1, {
      finished: true,
      state: {},
      summary: "12/12",
    });
    expect(completedToday(newPlayer(), progress, NOW)).toEqual([]);
  });

  it("includes today's actual Которыб score", () => {
    const day = dayIndexSince(hubGame("kotoryb").anchor, NOW);
    const parsed = newPlayer();
    parsed.days[String(day)] = { live: true, guesses: [], results: ["win", "half", "lose"] };
    expect(completedToday(parsed, emptyProgress(), NOW)).toEqual(["🐱🐠 Которыб · 1,5/3"]);
  });

  it("starts the copied result with imangulov.uk and includes emoji statistics", () => {
    expect(hubShareText(["🔮 Кругозор · 6/12", "🔤 Анаграмма дня · 15/20"])).toBe(
      "https://imangulov.uk\n🔮 Кругозор · 6/12\n🔤 Анаграмма дня · 15/20",
    );
    expect(hubShareText([])).toBe("");
  });
});
