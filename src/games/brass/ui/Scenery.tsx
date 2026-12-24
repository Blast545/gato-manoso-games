// The country behind the towns: hills, fields and woods at dusk. Placed once,
// by a fixed rule, clear of the towns and routes.

import { memo } from 'react';
import type { JSX } from 'react';
import { LABEL, MAP_HEIGHT, MAP_WIDTH, MARKET_BOX, PLACES, ROUTE_SHAPES, townBox } from './mapLayout';

/** The land runs on past the edge of the map, for frames of another shape. */
const COUNTRY = { x: -700, y: -500, width: MAP_WIDTH + 1400, height: MAP_HEIGHT + 1000 };

const HILLS = [
  [237, 190, 343, 120],
  [739, 330, 303, 90],
  [1478, 230, 277, 90],
  [118, 420, 250, 120],
  [844, 720, 396, 130],
  [1267, 700, 303, 100],
  [211, 830, 316, 110],
  [1188, 930, 369, 100],
  [620, 960, 290, 90],
  [1438, 960, 250, 90],
  [1056, 170, 290, 80],
  [396, 640, 264, 90],
] as const;

interface Tree {
  x: number;
  y: number;
  size: number;
}

/** Trees in small groups, wherever the map is empty. */
const TREES: readonly Tree[] = (() => {
  const boxes = [...PLACES.map(townBox), MARKET_BOX];
  const road: { x: number; y: number }[] = [];
  for (const { d } of ROUTE_SHAPES.values()) {
    const n = [...d.matchAll(/-?[\d.]+/g)].map((m) => Number(m[0]));
    const [ax = 0, ay = 0, cx = 0, cy = 0, bx = 0, by = 0] = n;
    for (let t = 0; t <= 1; t += 0.04) {
      road.push({
        x: (1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx,
        y: (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by,
      });
    }
  }
  const free = (x: number, y: number): boolean =>
    x > 14 &&
    x < MAP_WIDTH - 14 &&
    y > 20 &&
    y < MAP_HEIGHT - 10 &&
    !boxes.some((b) => x > b.x - 18 && x < b.x + b.w + 18 && y > b.y - 14 && y < b.y + b.h + LABEL + 22) &&
    !road.some((p) => Math.hypot(p.x - x, p.y - y) < 26);
  let seed = 11;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const trees: Tree[] = [];
  for (let group = 0; group < 130; group++) {
    const [gx, gy] = [next() * MAP_WIDTH, next() * MAP_HEIGHT];
    const count = 3 + Math.floor(next() * 5);
    for (let i = 0; i < count; i++) {
      const [x, y] = [gx + (next() - 0.5) * 90, gy + (next() - 0.5) * 40];
      if (free(x, y)) trees.push({ x, y, size: 12 + next() * 10 });
    }
  }
  return trees.sort((a, b) => a.y - b.y);
})();

export const Scenery = memo(function Scenery(): JSX.Element {
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="land" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#3f5a4c" />
          <stop offset="0.55" stopColor="#4b5f45" />
          <stop offset="1" stopColor="#5e6440" />
        </linearGradient>
        <radialGradient id="hill" cy="0.1" r="0.95">
          <stop offset="0" stopColor="#8d9660" stopOpacity="0.5" />
          <stop offset="0.7" stopColor="#6d7c50" stopOpacity="0.16" />
          <stop offset="1" stopColor="#6d7c50" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamplight">
          <stop offset="0" stopColor="#ffc873" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffc873" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vignette" r="0.75">
          <stop offset="0.5" stopColor="#101a1c" stopOpacity="0" />
          <stop offset="1" stopColor="#101a1c" stopOpacity="0.62" />
        </radialGradient>
      </defs>
      <rect {...COUNTRY} fill="url(#land)" />
      {HILLS.map(([x, y, rx, ry], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#hill)" />
          {[0.82, 0.58, 0.34].map((k) => (
            <ellipse
              key={k}
              cx={x}
              cy={y - ry * (1 - k) * 0.35}
              rx={rx * k}
              ry={ry * k}
              fill="none"
              stroke="#c9c98a"
              strokeOpacity="0.09"
              strokeWidth="2"
            />
          ))}
        </g>
      ))}
      {TREES.map(({ x, y, size }, i) => (
        <g key={i}>
          <ellipse cx={x + 2} cy={y + size * 0.55} rx={size * 0.6} ry={size * 0.22} fill="#1c2a22" opacity="0.5" />
          <circle cx={x} cy={y} r={size * 0.55} fill={i % 3 === 0 ? '#2f4a36' : '#365440'} />
          <circle cx={x - size * 0.15} cy={y - size * 0.18} r={size * 0.3} fill="#557250" />
        </g>
      ))}
      <rect {...COUNTRY} fill="url(#vignette)" />
    </g>
  );
});
