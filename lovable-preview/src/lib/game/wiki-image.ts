import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

const summarySchema = z.object({
  description: z.string().optional(),
  extract: z.string().optional(),
  thumbnail: z
    .object({
      height: z.number().positive(),
      source: z.url(),
      width: z.number().positive(),
    })
    .optional(),
});

/** The lead picture of a Wikipedia article. */
export interface WikiImage {
  /** Address of the picture. */
  source: string;
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
}

/** What Wikipedia says about an article, as far as this game reads it. */
export type WikiSummary = z.infer<typeof summarySchema>;

/**
 * Reads the lead picture out of Wikipedia's article summary.
 *
 * @param summary - The summary Wikipedia returned.
 * @returns The picture, or null when the article has none.
 */
export function wikiImageOf(summary: WikiSummary): WikiImage | null {
  if (summary.thumbnail === undefined) {
    return null;
  }
  const { height, source, width } = summary.thumbnail;
  return { height, source, width };
}

/** What an answer is, in a few plain words taken from Wikipedia. */
export interface WikiAbout {
  /** One line saying what it is; empty when Wikipedia has none. */
  what: string;
  /** The opening of the article, at most two sentences, cleaned for reading; empty when there is none. */
  text: string;
}

const STRESS = /\u0301/gu;
const BRACKETS = /\s*\([^()]*\)/gu;
const NOTES = /\[[^\]]*\]/gu;
const SPACES = /\s+/gu;
const SENTENCE_END = /(?<=[.!?…])\s+(?=[А-ЯЁA-Z«"\d])/u;
const MAX_SENTENCES = 2;
const MAX_LENGTH = 320;

/**
 * Makes the opening of a Wikipedia article easy to read: no stress marks, no bracketed asides
 * (pronunciations, dates, other names), at most two sentences. The words stay Wikipedia's own.
 *
 * @param summary - The summary Wikipedia returned.
 * @returns What the answer is and a short text about it, or null when Wikipedia says nothing.
 */
export function wikiAboutOf(summary: WikiSummary): WikiAbout | null {
  const what = (summary.description ?? "").trim();
  const clean = (summary.extract ?? "")
    .replaceAll(STRESS, "")
    .replaceAll(NOTES, "")
    .replaceAll(BRACKETS, "")
    .replaceAll(BRACKETS, "")
    .replaceAll(SPACES, " ")
    .trim();
  const sentences = clean.split(SENTENCE_END);
  const first = sentences[0] ?? "";
  const pair = sentences.slice(0, MAX_SENTENCES).join(" ");
  const text = pair.length > MAX_LENGTH ? first : pair;
  if (what === "" && text === "") {
    return null;
  }
  return { text, what: what === "" ? "" : `${what.charAt(0).toUpperCase()}${what.slice(1)}` };
}

async function fetchSummary(title: string): Promise<WikiSummary | null> {
  const page = encodeURIComponent(title.replaceAll(" ", "_"));
  try {
    const response = await fetch(`https://ru.wikipedia.org/api/rest_v1/page/summary/${page}`);
    if (!response.ok) {
      return null;
    }
    const parsed = summarySchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** How to load and cache the short text about one article. */
export interface WikiAboutQuery {
  /** Cache key. */
  queryKey: ReadonlyArray<string>;
  /** Loads the text. */
  queryFn: () => Promise<WikiAbout | null>;
  /** An article's opening does not change while playing. */
  staleTime: number;
}

/**
 * Describes how to load and cache the short text about one article.
 *
 * @param title - Article title.
 * @returns Query options for the text.
 */
export function wikiAboutQuery(title: string): WikiAboutQuery {
  return {
    queryFn: async () => {
      const summary = await fetchSummary(title);
      return summary === null ? null : wikiAboutOf(summary);
    },
    queryKey: ["wiki-about", title],
    staleTime: Infinity,
  };
}

/**
 * Loads the lead picture of a Russian Wikipedia article.
 *
 * @param title - Article title.
 * @returns The picture, or null when the article has none or Wikipedia did not answer.
 */
export async function fetchWikiImage(title: string): Promise<WikiImage | null> {
  const summary = await fetchSummary(title);
  return summary === null ? null : wikiImageOf(summary);
}

/**
 * Describes how to load and cache the picture of one article.
 *
 * @param title - Article title.
 * @returns Query options for the picture.
 */
export function wikiImageQuery(title: string): ReturnType<typeof queryOptions<WikiImage | null>> {
  return queryOptions<WikiImage | null>({
    queryFn: async () => {
      const image = await fetchWikiImage(title);
      return image;
    },
    queryKey: ["wiki-image", title],
    staleTime: Infinity,
  });
}
