/**
 * Release check: opens every link the Кругозор quizzes add and fails when one is broken.
 * Run with `bun run check:media`.
 */
import process from "node:process";

import { mediaToCheck } from "../src/lib/games/krugozor-extras";
import type { MediaItem } from "../src/lib/games/krugozor-extras";
import { INSPIRATIONS } from "../src/lib/hub/inspirations";

const PAUSE = 400;
const AGENT = { "User-Agent": "krugozor-media-check/1.0 (https://imangulov.uk)" };

async function report(item: Readonly<MediaItem>, order: number): Promise<boolean> {
  await new Promise((resolve) => {
    setTimeout(resolve, order * PAUSE);
  });
  const probe = item.address.includes("youtube.com/")
    ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(item.address)}`
    : item.address;
  const response = await fetch(probe, { headers: AGENT });
  if (!response.ok) {
    process.stdout.write(
      `✕ ${item.quiz} · ${item.card}: ссылка недоступна (${String(response.status)}) — ${item.address}\n`,
    );
  }
  return response.ok;
}

const items = [
  ...mediaToCheck(),
  ...INSPIRATIONS.map((game) => ({
    address: game.url,
    card: game.title,
    quiz: "Игры других авторов",
  })),
  { address: "https://t.me/researchfromt", card: "Татьяна Придченко", quiz: "Главная" },
];
const results = await Promise.all(items.map((item, order) => report(item, order)));
const broken = results.filter((fine) => !fine).length;
process.stdout.write(`Проверено: ${String(items.length)}, сломано: ${String(broken)}\n`);
process.exitCode = broken === 0 ? 0 : 1;
