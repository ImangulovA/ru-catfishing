const ROW = 5;

/**
 * Lays emoji cells out in rows of five, the way daily games share a result.
 *
 * @param cells - One emoji per step of the game.
 * @returns The rows, one per line.
 */
export function emojiRows(cells: ReadonlyArray<string>): string {
  const rows: Array<string> = [];
  for (let start = 0; start < cells.length; start += ROW) {
    rows.push(cells.slice(start, start + ROW).join(""));
  }
  return rows.join("\n");
}

const NEAR = 500;
const MIDDLE = 2000;
const FAR = 6000;

function square(distance: number): string {
  if (distance <= NEAR) {
    return "🟩";
  }
  if (distance <= MIDDLE) {
    return "🟨";
  }
  return distance <= FAR ? "🟧" : "🟥";
}

/**
 * Draws the flights of a day of «Куда летим?» the way the original shares them: one square per flight,
 * coloured by how close it landed to the mystery city; a plane for the flight that found it, a cross
 * at the end of a day that did not.
 *
 * @param dists - Distance to the mystery city after each flight, km.
 * @param won - Whether the city was found.
 * @returns One line of emoji, with no empty cells.
 */
export function flightSquares(dists: ReadonlyArray<number>, won: boolean): string {
  const cells = dists.map((distance, index) =>
    won && index === dists.length - 1 ? "✈️" : square(distance),
  );
  return `${cells.join("")}${won ? "" : "❌"}`;
}
