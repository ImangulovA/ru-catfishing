import { geoEqualEarth, geoGraticule10, geoInterpolate, geoPath } from "d3-geo";

/** A stop of the route. */
export interface RouteStop {
  name: string;
  lon: number;
  lat: number;
}

/** Outlines the picture draws. */
export interface RouteWorld {
  land: { type: "MultiPolygon"; coordinates: Array<Array<Array<[number, number]>>> };
  borders: { type: "MultiLineString"; coordinates: Array<Array<[number, number]>> };
}

/** Colours of the picture, read from the design tokens by the caller. */
export interface RoutePalette {
  paper: string;
  text: string;
  muted: string;
  sea: string;
  land: string;
  ok: string;
  accent: string;
  bad: string;
}

/** Everything the picture shows. */
export interface RouteCard {
  /** Start first, the found city last. */
  stops: ReadonlyArray<RouteStop>;
  /** Distance to the mystery city after each flight, km. */
  dists: ReadonlyArray<number>;
  /** Total distance flown, km. */
  km: number;
  /** Hints taken. */
  hints: number;
  /** Line under the title: day number and date. */
  subtitle: string;
  /** Address printed at the bottom. */
  address: string;
}

const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 64;
const MAP = { height: 820, left: 56, top: 210 };
const PAD = 110;
const MAX_SCALE = 1400;
const STEPS = 32;
const NEAR = 500;
const MIDDLE = 2000;
const FAR = 6000;
const SANS = "system-ui, sans-serif";
const FULL = 2 * Math.PI;

/**
 * Picks the colour of a flight by how close it landed to the mystery city.
 *
 * @param distance - Distance to the mystery city, km.
 * @param palette - Colours.
 * @returns A colour.
 */
function legColor(distance: number, palette: Readonly<RoutePalette>): string {
  if (distance <= NEAR) {
    return palette.ok;
  }
  if (distance <= MIDDLE) {
    return palette.sea;
  }
  return distance <= FAR ? palette.accent : palette.bad;
}

/**
 * Chooses the word form for a number of flights.
 *
 * @param count - Number of flights.
 * @returns «перелёт», «перелёта» or «перелётов».
 */
export function flightsWord(count: number): string {
  const ten = count % 10;
  const hundred = count % 100;
  if (ten === 1 && hundred !== 11) {
    return "перелёт";
  }
  return ten >= 2 && ten <= 4 && !(hundred >= 12 && hundred <= 14) ? "перелёта" : "перелётов";
}

function box(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const radius = 26;
  context.beginPath();
  context.roundRect(x, y, w, h, radius);
}

/**
 * Draws the route of a won day as a picture, entirely in the browser.
 *
 * @param card - What to show.
 * @param world - Land and borders.
 * @param palette - Colours.
 * @returns The canvas, or null when the browser cannot draw.
 */
export function drawRouteImage(
  card: Readonly<RouteCard>,
  world: Readonly<RouteWorld>,
  palette: Readonly<RoutePalette>,
): HTMLCanvasElement | null {
  const first = card.stops[0];
  const last = card.stops.at(-1);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (context === null || first === undefined || last === undefined) {
    return null;
  }
  context.fillStyle = palette.paper;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = palette.text;
  context.font = `800 64px ${SANS}`;
  context.fillText("Куда летим?", MARGIN, 118);
  context.font = `500 32px ${SANS}`;
  context.fillStyle = palette.muted;
  context.fillText(card.subtitle, MARGIN, 168);

  const width = WIDTH - 2 * MAP.left;
  context.save();
  box(context, MAP.left, MAP.top, width, MAP.height);
  context.fillStyle = palette.sea;
  context.fill();
  context.clip();

  const arcs = card.stops.slice(1).map((stop, index) => {
    const from = card.stops[index] ?? stop;
    const between = geoInterpolate([from.lon, from.lat], [stop.lon, stop.lat]);
    return Array.from({ length: STEPS + 1 }, (_, step) => between(step / STEPS));
  });
  const middle = geoInterpolate([first.lon, first.lat], [last.lon, last.lat])(1 / 2);
  const projection = geoEqualEarth().rotate([-middle[0], 0]);
  projection.fitExtent(
    [
      [MAP.left + PAD, MAP.top + PAD],
      [MAP.left + width - PAD, MAP.top + MAP.height - PAD],
    ],
    { coordinates: arcs.flat(), type: "MultiPoint" },
  );
  if (projection.scale() > MAX_SCALE) {
    const centre: [number, number] = [MAP.left + width / 2, MAP.top + MAP.height / 2];
    const held = projection.invert?.(centre) ?? middle;
    projection.scale(MAX_SCALE);
    const moved = projection(held) ?? centre;
    const [x, y] = projection.translate();
    projection.translate([x + centre[0] - moved[0], y + centre[1] - moved[1]]);
  }
  const path = geoPath(projection, context);
  context.beginPath();
  path(geoGraticule10());
  context.strokeStyle = palette.paper;
  context.lineWidth = 1.2;
  context.stroke();
  context.beginPath();
  path(world.land);
  context.fillStyle = palette.land;
  context.fill();
  context.beginPath();
  path(world.borders);
  context.strokeStyle = palette.muted;
  context.lineWidth = 1;
  context.stroke();

  context.lineCap = "round";
  context.lineJoin = "round";
  arcs.forEach((coordinates, index) => {
    const win = index === arcs.length - 1;
    context.beginPath();
    path({ coordinates, type: "LineString" });
    context.strokeStyle = palette.paper;
    context.lineWidth = win ? 15 : 12;
    context.stroke();
    context.beginPath();
    path({ coordinates, type: "LineString" });
    context.strokeStyle = win ? palette.text : legColor(card.dists[index] ?? 0, palette);
    context.lineWidth = win ? 9 : 7;
    context.stroke();
  });

  const points = card.stops.map((stop) => projection([stop.lon, stop.lat]));
  points.forEach((xy, index) => {
    if (xy === null) {
      return;
    }
    const edge = index === 0 || index === points.length - 1;
    context.beginPath();
    context.arc(xy[0], xy[1], edge ? 22 : 17, 0, FULL);
    context.fillStyle = edge ? palette.text : palette.paper;
    context.fill();
    context.lineWidth = 3.5;
    context.strokeStyle = palette.text;
    context.stroke();
    if (!edge) {
      context.fillStyle = palette.text;
      context.font = `800 20px ${SANS}`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(index), xy[0], xy[1] + 1);
    }
  });
  const label = (text: string, xy: [number, number] | null): void => {
    if (xy === null) {
      return;
    }
    const right = xy[0] > MAP.left + width * 0.62;
    context.font = `700 30px ${SANS}`;
    context.textAlign = right ? "right" : "left";
    context.textBaseline = "middle";
    context.lineWidth = 8;
    context.strokeStyle = palette.paper;
    context.strokeText(text, xy[0] + (right ? -34 : 34), xy[1]);
    context.fillStyle = palette.text;
    context.fillText(text, xy[0] + (right ? -34 : 34), xy[1]);
  };
  label(`${first.name} (старт)`, points[0] ?? null);
  label(last.name, points.at(-1) ?? null);
  context.restore();

  const flights = card.stops.length - 1;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = palette.text;
  context.font = `800 52px ${SANS}`;
  context.fillText(`${last.name} за ${String(flights)} ${flightsWord(flights)}`, MARGIN, 1122);
  const gap = 10;
  const size = Math.min(40, Math.floor((WIDTH - 2 * MARGIN) / Math.max(1, flights)) - gap);
  card.dists.forEach((distance, index) => {
    context.fillStyle = index === flights - 1 ? palette.text : legColor(distance, palette);
    context.beginPath();
    context.roundRect(MARGIN + index * (size + gap), 1150, size, size, 8);
    context.fill();
  });
  context.fillStyle = palette.muted;
  context.font = `600 32px ${SANS}`;
  const hints = card.hints > 0 ? ` · подсказок ${String(card.hints)}` : "";
  context.fillText(`${card.km.toLocaleString("ru-RU")} км${hints}`, MARGIN, 1250);
  context.font = `500 28px ${SANS}`;
  context.fillText(card.address, MARGIN, 1300);
  return canvas;
}
