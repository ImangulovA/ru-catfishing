const STOPWORDS = new Set(["the", "of", "о", "об", "обо", "и", "а", "но", "в", "во", "на", "не"]);
const INFLECTIONS = "аеиоуыюяь";
const MIN_STEM_LENGTH = 4;
const HEX_RADIX = 16;

function stem(word: string): string {
  const last = word.at(-1);
  if (word.length >= MIN_STEM_LENGTH && last !== undefined && INFLECTIONS.includes(last)) {
    return word.slice(0, -1);
  }
  return word;
}

/**
 * Normalises a guess the same way the original game does, so its hash matches the shipped answers.
 *
 * @param raw - Text the player typed.
 * @returns Lowercased, typo-tolerant, word-order-independent form.
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll("э", "е")
    .replaceAll("й", "и")
    .replaceAll(/\([^)]*\)/gu, " ")
    .replaceAll(/['’‘ʼ`]/gu, "")
    .replaceAll(/[^а-яa-z0-9 ]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim()
    .replaceAll(/(.)\1+/gu, "$1")
    .split(" ")
    .filter((word) => word !== "" && !STOPWORDS.has(word))
    .map((word) => stem(word))
    .toSorted()
    .join(" ");
}

/**
 * Hashes text with SHA-256.
 *
 * @param text - Text to hash.
 * @returns Lowercase hex digest.
 */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(HEX_RADIX).padStart(2, "0"),
  ).join("");
}

/**
 * Decodes the stored article title.
 *
 * @param encoded - Base64 of the UTF-8 title.
 * @returns The article title.
 */
export function decodeReveal(encoded: string): string {
  const bytes = Uint8Array.from(atob(encoded), (char) => char.codePointAt(0) ?? 0);
  return new TextDecoder().decode(bytes);
}

/**
 * Checks a guess against a puzzle's accepted answers.
 *
 * @param guess - Text the player typed.
 * @param accept - SHA-256 digests of accepted normalised answers.
 * @returns Whether the guess is accepted.
 */
export async function isAccepted(guess: string, accept: ReadonlyArray<string>): Promise<boolean> {
  const normalized = normalizeAnswer(guess);
  if (normalized === "") {
    return false;
  }
  return accept.includes(await sha256Hex(normalized));
}

/**
 * Builds the Russian Wikipedia address of an article.
 *
 * @param title - Article title.
 * @returns Article URL.
 */
export function wikiUrl(title: string): string {
  return `https://ru.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
}
