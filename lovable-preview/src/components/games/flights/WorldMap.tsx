import {
  geoDistance,
  geoEqualEarth,
  geoGraticule10,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import type { GeoProjection } from "d3-geo";
import { useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { z } from "zod";

import { Button } from "@/design-system/reading-room/Button";
import { cx } from "@/design-system/reading-room/cx";
import type { City } from "@/lib/games/flights";

const point = z.tuple([z.number(), z.number()]);

/** Outlines of land and country borders: the original game's Natural Earth map, converted to plain outlines. */
export const worldSchema = z.object({
  borders: z.object({ coordinates: z.array(z.array(point)), type: z.literal("MultiLineString") }),
  land: z.object({
    coordinates: z.array(z.array(z.array(point))),
    type: z.literal("MultiPolygon"),
  }),
});
export type World = z.infer<typeof worldSchema>;

const WIDTH = 640;
const HEIGHT = 400;
const GLOBE_SCALE = 192;
const PAD = 4;
const QUARTER_TURN = Math.PI / 2;
const REACH_PX = 22;
/* The plane of the original game, nose to the right. */
const PLANE =
  "M11 0L4 -2L-1 -10L-4 -10L-1 -2L-7 -2L-10 -5L-12 -5L-10 0L-12 5L-10 5L-7 2L-1 2L-4 10L-1 10L4 2Z";
const FLIGHT_BASE_MS = 1500;
const FLIGHT_EXTRA_MS = 2200;
const TRAIL_STEPS = 64;
const TANGENT = 0.005;
const HALF_TURN_DEG = 180;

function easeInOut(t: number): number {
  return t < 1 / 2 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export interface WorldMapProps {
  /** Land and borders. */
  world: World;
  /** Cities shown as dots that can be picked. */
  dots: ReadonlyArray<City>;
  /** Route so far, start first. */
  visited: ReadonlyArray<City>;
  /** City the plane is in; the map centres on it. */
  current: City;
  /** City picked but not flown to yet. */
  pending: City | null;
  /** The mystery city, once the day is over. */
  answer: City | null;
  /** Called when a dot is picked. */
  onPick: (city: City) => void;
}

/**
 * The world as a globe or a flat Equal Earth map, with the route and pickable city dots.
 *
 * @param props - Map data and the route.
 * @returns The map.
 */
export function WorldMap(props: WorldMapProps): ReactElement {
  const { world, dots, visited, current, pending, answer, onPick } = props;
  const [flat, setFlat] = useState(false);
  const [settled, setSettled] = useState(current);
  const [progress, setProgress] = useState(0);
  const flying = settled.idx !== current.idx;
  const between = useMemo(
    () => geoInterpolate([settled.lon, settled.lat], [current.lon, current.lat]),
    [settled.lon, settled.lat, current.lon, current.lat],
  );

  /* The original flight: along the great circle, 1.5–3.7 s by distance, eased, the map follows the plane. */
  useEffect(() => {
    let frame = 0;
    const distance = geoDistance([settled.lon, settled.lat], [current.lon, current.lat]);
    const duration = FLIGHT_BASE_MS + FLIGHT_EXTRA_MS * (distance / Math.PI);
    const start = performance.now();
    const step = (now: number): void => {
      const raw = Math.min(1, (now - start) / duration);
      if (raw < 1) {
        setProgress(easeInOut(raw));
        frame = requestAnimationFrame(step);
      } else {
        setProgress(0);
        setSettled(current);
      }
    };
    if (settled.idx !== current.idx) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setSettled(current);
      } else {
        frame = requestAnimationFrame(step);
      }
    }
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [settled, current]);

  const [lon, lat] = flying ? between(progress) : [current.lon, current.lat];

  const projection = useMemo((): GeoProjection => {
    if (flat) {
      return geoEqualEarth()
        .rotate([-lon, 0])
        .fitExtent(
          [
            [PAD, PAD],
            [WIDTH - PAD, HEIGHT - PAD],
          ],
          { type: "Sphere" },
        );
    }
    return geoOrthographic()
      .clipAngle(90)
      .precision(0.3)
      .rotate([-lon, -lat])
      .scale(GLOBE_SCALE)
      .translate([WIDTH / 2, HEIGHT / 2]);
  }, [flat, lon, lat]);

  const outlines = useMemo(() => {
    const path = geoPath(projection);
    return {
      borders: path(world.borders) ?? "",
      graticule: path(geoGraticule10()) ?? "",
      land: path(world.land) ?? "",
      sphere: path({ type: "Sphere" }) ?? "",
    };
  }, [projection, world]);

  const route =
    geoPath(projection)({
      coordinates: (flying ? visited.slice(0, -1) : visited).map((city) => [city.lon, city.lat]),
      type: "LineString",
    }) ?? "";

  let plane: ReactElement | null = null;
  if (flying) {
    const path = geoPath(projection);
    const done = Math.floor(progress * TRAIL_STEPS);
    const trail = [
      ...Array.from({ length: done + 1 }, (_, index) => between(index / TRAIL_STEPS)),
      between(progress),
    ];
    const at = projection(between(progress));
    const back = projection(between(Math.max(0, progress - TANGENT)));
    const ahead = projection(between(Math.min(1, progress + TANGENT)));
    const turn =
      back === null || ahead === null
        ? 0
        : (Math.atan2(ahead[1] - back[1], ahead[0] - back[0]) * HALF_TURN_DEG) / Math.PI;
    plane = (
      <>
        <path
          className="kr-map__route kr-map__route--ahead"
          d={path({ coordinates: [between(0), between(1)], type: "LineString" }) ?? ""}
        />
        <path
          className="kr-map__route kr-map__route--trail"
          d={path({ coordinates: trail, type: "LineString" }) ?? ""}
        />
        {at === null ? null : (
          <path
            className="kr-map__plane"
            d={PLANE}
            transform={`translate(${String(at[0])} ${String(at[1])}) rotate(${String(turn)})`}
          />
        )}
      </>
    );
  }

  const place = (city: City): [number, number] | null => {
    const hidden =
      !flat && geoDistance([city.lon, city.lat], [lon, lat]) > QUARTER_TURN;
    return hidden ? null : projection([city.lon, city.lat]);
  };

  const marked = [
    ...visited,
    ...(pending === null ? [] : [pending]),
    ...(answer === null ? [] : [answer]),
  ];
  const names = marked.map((city) => city.name).join(" → ");

  return (
    <div className="kr-map">
      <div className="kr-map__frame">
        <svg
          viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
          role="img"
          aria-label={`Карта мира. Маршрут: ${names}`}
        >
          <path className="kr-map__sea" d={outlines.sphere} />
          <path className="kr-map__grid" d={outlines.graticule} />
          <path className="kr-map__land" d={outlines.land} />
          <path className="kr-map__borders" d={outlines.borders} />
          <path className="kr-map__route" d={route} />
          {plane}
          {[...dots.toReversed(), ...marked].map((city, index) => {
            const xy = place(city);
            return xy === null ? null : (
              <circle
                key={`${String(city.idx)}-${index < dots.length ? "dot" : "mark"}`}
                className={cx(
                  "kr-map__dot",
                  visited.some((each) => each.idx === city.idx) && "kr-map__dot--been",
                  !flying && city.idx === current.idx && "kr-map__dot--here",
                  city.idx === pending?.idx && "kr-map__dot--pending",
                  city.idx === answer?.idx && "kr-map__dot--answer",
                )}
                data-city={city.name}
                cx={xy[0]}
                cy={xy[1]}
                r={3}
              />
            );
          })}
          {marked.map((city) => {
            const xy = place(city);
            return xy === null ? null : (
              <text key={city.idx} className="kr-map__label" x={xy[0] + 9} y={xy[1] + 4}>
                {city.name}
              </text>
            );
          })}
        </svg>
        <button
          type="button"
          tabIndex={-1}
          className="kr-map__pick"
          disabled={answer !== null}
          aria-label="Выбрать город на карте"
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const unit = WIDTH / box.width;
            const x = (event.clientX - box.left) * unit;
            const y = (event.clientY - box.top) * unit;
            let nearest: City | null = null;
            let reach = REACH_PX * unit;
            for (const city of dots) {
              const xy = place(city);
              const away = xy === null ? Infinity : Math.hypot(xy[0] - x, xy[1] - y);
              if (away < reach && !visited.some((each) => each.idx === city.idx)) {
                nearest = city;
                reach = away;
              }
            }
            if (nearest !== null) {
              onPick(nearest);
            }
          }}
        />
      </div>
      <Button
        variant="ghost"
        aria-pressed={flat}
        onClick={() => {
          setFlat(!flat);
        }}
      >
        {flat ? "Глобус" : "Плоская карта"}
      </Button>
    </div>
  );
}
