// One industry tile, drawn on a square of side SLOT.

import type { JSX } from 'react';
import { tileSpec } from '../engine/data';
import type { Tile } from '../engine/types';
import { Mark } from './art/Icon';
import { INDUSTRY_ICONS, colorOf, inkOf } from './looks';
import { SLOT } from './mapLayout';

const CUBES = { coal: '#454c56', iron: '#e0762b' } as const;

export function TileArt({ tile }: { tile: Tile }): JSX.Element {
  const spec = tileSpec(tile.industry, tile.level);
  const color = colorOf(tile.owner);
  const ink = inkOf(tile.owner);
  const icon = INDUSTRY_ICONS[tile.industry];
  if (tile.flipped) {
    return (
      <g>
        <rect width={SLOT} height={SLOT} rx="10" fill={ink} stroke={color} strokeWidth="5" />
        <Mark id={icon} x={SLOT / 2} y={27} size={36} fill="#fff6e0" />
        <rect x="13" y={SLOT - 26} width={SLOT - 26} height="21" rx="10.5" fill="#ffd36b" />
        <text x={SLOT / 2} y={SLOT - 9} className="tile-points">
          {spec.vp}
        </text>
      </g>
    );
  }
  const stock = Array.from({ length: tile.stock }, (_, i) => i);
  const width = Math.min(11, 56 / Math.max(1, tile.stock));
  return (
    <g>
      <rect width={SLOT} height={SLOT} rx="10" fill="#f7e9cb" stroke={color} strokeWidth="6" />
      <Mark
        id={icon}
        x={SLOT / 2 + 4}
        y={stock.length > 0 ? 30 : 38}
        size={stock.length > 0 ? 38 : 46}
        fill={ink}
      />
      <text x="8" y="22" className="tile-level">
        {tile.level}
      </text>
      {stock.map((i) => {
        const x = SLOT / 2 + (i - (stock.length - 1) / 2) * (width + 1);
        if (tile.industry === 'brewery') {
          return <Mark key={i} id="beer" x={SLOT / 2 + (i - (stock.length - 1) / 2) * 21} y={SLOT - 14} size={20} fill="#8a4b14" />;
        }
        return (
          <rect
            key={i}
            x={x - width / 2}
            y={SLOT - 19}
            width={width}
            height="12"
            rx="1.5"
            fill={CUBES[tile.industry as keyof typeof CUBES]}
          />
        );
      })}
    </g>
  );
}
