import type { CSSProperties } from "react";

/**
 * Passes design-system custom properties to a `style` prop.
 *
 * @param vars - Custom properties by name.
 * @returns The same values, typed as a style.
 */
export function cssVars(vars: Readonly<Record<`--${string}`, string | number>>): CSSProperties {
  return vars;
}
