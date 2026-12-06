import akrosstih from "@/design-system/reading-room/assets/akrosstih.webp";
import anagramma from "@/design-system/reading-room/assets/anagramma.webp";
import battleships from "@/design-system/reading-room/assets/battleships.webp";
import kotoryb from "@/design-system/reading-room/assets/kotoryb-hook.webp";
import krugozor from "@/design-system/reading-room/assets/krugozor.webp";
import kudaLetim from "@/design-system/reading-room/assets/kuda-letim.webp";
import trainTracks from "@/design-system/reading-room/assets/train-tracks.webp";
import { KOTORYB_ANCHOR } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";

/** Address of the live site with the games that are not rebuilt in this visualisation. */
export const LIVE_SITE = "https://imangulov.uk";

/** Addresses of the games rebuilt here; they mirror the paths of the live site. */
export type GameRoute =
  | "/kotoryb"
  | "/krugozor"
  | "/destination_unknown"
  | "/acrosstikh"
  | "/train-tracks"
  | "/battleships"
  | "/ru-anagram-daily"
  | "/anagram-daily";

/** One game of the hub. */
export interface HubGame {
  /** Stable id. */
  id: string;
  /** Name on the card. */
  name: string;
  /** What the game is, in one line. */
  tagline: string;
  /** Pastel token of the game. */
  color: string;
  /** Clay illustration. */
  illustration: string;
  /** Path of the game on the live site. */
  path: string;
  /** Where the archive lives, relative to the game. */
  archive: string;
  /** Date of day 0. */
  anchor: Anchor;
  /** Whether the game is marked as new. */
  isNew: boolean;
  /** Whether the game is rebuilt inside this visualisation. */
  local: boolean;
  /** Address of the game's prototype here, or null when it only exists on the live site. */
  route: GameRoute | null;
}

/** Games of the hub, in the order of the original site. */
export const HUB_GAMES: ReadonlyArray<HubGame> = [
  {
    anchor: { day: 4, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-krugozor)",
    id: "krugozor",
    illustration: krugozor,
    isNew: true,
    local: false,
    name: "Кругозор",
    path: "/krugozor/",
    route: "/krugozor",
    tagline: "Четыре короткие викторины в день: соберите 6 шаров из 12.",
  },
  {
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-kuda-letim)",
    id: "kuda-letim",
    illustration: kudaLetim,
    isNew: true,
    local: false,
    name: "Куда летим?",
    path: "/destination_unknown/",
    route: "/destination_unknown",
    tagline: "Найдите загаданный город, перелетая между городами и читая подсказки.",
  },
  {
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-akrosstih)",
    id: "akrosstih",
    illustration: akrosstih,
    isNew: true,
    local: false,
    name: "Акросстих",
    path: "/acrosstikh/",
    route: "/acrosstikh",
    tagline: "Разгадайте подсказки: первые буквы ответов сложатся в скрытый факт.",
  },
  {
    anchor: { day: 3, month: 6, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-train-tracks)",
    id: "train-tracks",
    illustration: trainTracks,
    isNew: false,
    local: false,
    name: "Рельсы-рельсы",
    path: "/train-tracks/",
    route: "/train-tracks",
    tagline: "Проложите одну железную дорогу от входа до выхода.",
  },
  {
    anchor: { day: 3, month: 6, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-battleships)",
    id: "battleships",
    illustration: battleships,
    isNew: false,
    local: false,
    name: "Морской бой",
    path: "/battleships/",
    route: "/battleships",
    tagline: "Найдите спрятанный флот по подсказкам у строк и столбцов.",
  },
  {
    anchor: KOTORYB_ANCHOR,
    archive: "archive",
    color: "var(--pb-game-kotoryb)",
    id: "kotoryb",
    illustration: kotoryb,
    isNew: false,
    local: true,
    name: "Которыб",
    path: "/ru-catfishing/",
    route: "/kotoryb",
    tagline: "Угадайте статью Википедии по её категориям.",
  },
  {
    anchor: { day: 6, month: 6, year: 2026 },
    archive: "#archive",
    color: "var(--pb-game-anagramma)",
    id: "anagramma",
    illustration: anagramma,
    isNew: false,
    local: false,
    name: "Анаграмма дня",
    path: "/ru-anagram-daily/",
    route: "/ru-anagram-daily",
    tagline: "Две подсказки, два слова — соберите из их букв третье.",
  },
  {
    anchor: { day: 5, month: 6, year: 2026 },
    archive: "#archive",
    color: "var(--pb-game-anagramma)",
    id: "anagram-daily",
    illustration: anagramma,
    isNew: false,
    local: false,
    name: "Anagram Daily",
    path: "/anagram-daily/",
    route: "/anagram-daily",
    tagline: "Та же анаграмма дня, но на английском.",
  },
];

/**
 * Finds a game of the hub by its id.
 *
 * @param id - Game id.
 * @returns The game.
 */
export function hubGame(id: string): HubGame {
  const game = HUB_GAMES.find((candidate) => candidate.id === id);
  if (game === undefined) {
    throw new Error(`Unknown game: ${id}`);
  }
  return game;
}
