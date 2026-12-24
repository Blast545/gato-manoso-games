// The country behind the towns, and the frame around the board. The picture is
// made by scripts/brass-art/land.py from the positions in mapLayout.ts: after
// moving a town or a route, render it again.

import { memo } from 'react';
import type { JSX } from 'react';
import land from '../art/land.webp';
import { MAP_HEIGHT, MAP_WIDTH } from './mapLayout';

/** The land runs on past the edge of the map, for frames of another shape. */
const EDGE = 160;

/** Ironwork in one corner of the frame. */
const CORNER = 'M8 78V8H78M8 60C34 58 58 34 60 8M8 40C22 38 38 22 40 8M20 20m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0';

export const Scenery = memo(function Scenery(): JSX.Element {
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d08a" />
          <stop offset="0.5" stopColor="#b17f35" />
          <stop offset="1" stopColor="#e0b364" />
        </linearGradient>
        <radialGradient id="lamplight">
          <stop offset="0" stopColor="#ffb45a" stopOpacity="0.42" />
          <stop offset="1" stopColor="#ffb45a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sheen" cx="0.5" cy="0.42" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
        <pattern id="brickwork" width="32" height="20" patternUnits="userSpaceOnUse">
          <rect width="32" height="20" fill="#5e2f1f" />
          <path d="M0 .5H32M0 10.5H32M8 0V10M24 10V20" stroke="#35190f" strokeWidth="1.6" />
        </pattern>
      </defs>
      <image
        href={land}
        x={-EDGE}
        y={-EDGE}
        width={MAP_WIDTH + 2 * EDGE}
        height={MAP_HEIGHT + 2 * EDGE}
        preserveAspectRatio="none"
      />
      <g fill="none" stroke="url(#brass)">
        <rect x="5" y="5" width={MAP_WIDTH - 10} height={MAP_HEIGHT - 10} strokeWidth="4" />
        <rect x="13" y="13" width={MAP_WIDTH - 26} height={MAP_HEIGHT - 26} strokeWidth="1.2" />
        {[
          '',
          `translate(${MAP_WIDTH} 0) scale(-1 1)`,
          `translate(0 ${MAP_HEIGHT}) scale(1 -1)`,
          `translate(${MAP_WIDTH} ${MAP_HEIGHT}) scale(-1 -1)`,
        ].map((at) => (
          <path key={at} d={CORNER} transform={at} strokeWidth="3" />
        ))}
      </g>
    </g>
  );
});
