/**
 * Joins class names, skipping empty ones.
 *
 * @param parts - Class names, or false/undefined to skip.
 * @returns One class string.
 */
export function cx(...parts: ReadonlyArray<string | false | undefined>): string {
  return parts.filter((part) => part !== false && part !== undefined && part !== "").join(" ");
}
