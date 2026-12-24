// One industry tile, drawn on a square of side SLOT.

import type { JSX } from 'react';
import { SELLABLE, tileSpec } from '../engine/data';
import type { Tile } from '../engine/types';
import { PieceMark, ROMAN } from './art/Piece';
import { colorOf, faceOf } from './looks';
import { SLOT } from './mapLayout';

const HEXAGON = 'M-19 0L-10-16H10L19 0L10 16H-10Z';

export function TileArt({ tile }: { tile: Tile }): JSX.Element {
  const spec = tileSpec(tile.industry, tile.level);
  const color = colorOf(tile.owner);
  if (tile.flipped) {
    // Finished tiles go dark, so that the ones still at work stand out.
    return (
      <g>
        <rect width={SLOT} height={SLOT} rx="6" fill="#2b2934" />
        <rect y={SLOT / 2} width={SLOT} height={SLOT / 2} rx="6" fill={faceOf(tile.owner)} />
        <PieceMark id={tile.industry} x={SLOT / 2} y={31} size={54} opacity={0.85} />
        <rect x="2.5" y="2.5" width={SLOT - 5} height={SLOT - 5} rx="4.5" fill="none" stroke={color} strokeWidth="5" />
        <g transform={`translate(${SLOT / 2} ${SLOT - 17})`}>
          <path d={HEXAGON} fill="#15131a" stroke="#f3d08a" strokeWidth="2.5" />
          <text y="8" className="tile-points">
            {spec.vp}
          </text>
        </g>
      </g>
    );
  }
  const stock = Array.from({ length: tile.stock }, (_, i) => i);
  const cube = tile.industry === 'brewery' ? 'beer' : tile.industry === 'iron' ? 'cubeIron' : 'cubeCoal';
  const step = Math.min(17, 56 / Math.max(1, tile.stock));
  return (
    <g>
      <rect width={SLOT} height={SLOT} rx="6" fill={faceOf(tile.owner)} />
      <rect width={SLOT} height={SLOT} rx="6" fill="url(#sheen)" />
      <PieceMark id={tile.industry} x={SLOT / 2 + 2} y={stock.length > 0 ? 33 : 38} size={stock.length > 0 ? 52 : 60} />
      <rect x="1.5" y="1.5" width={SLOT - 3} height={SLOT - 3} rx="5" fill="none" stroke={color} strokeWidth="3" />
      <text x="7" y="21" className="tile-level">
        {ROMAN[tile.level]}
      </text>
      {SELLABLE.includes(tile.industry) &&
        Array.from({ length: spec.beer }, (_, i) => (
          <PieceMark key={i} id="beer" x={SLOT - 13 - i * 13} y={14} size={17} />
        ))}
      {stock.length > 0 && <rect x="4" y={SLOT - 23} width={SLOT - 8} height="19" rx="4" fill="#0d0c12" opacity="0.62" />}
      {stock.map((i) => (
        <PieceMark
          key={i}
          id={cube}
          x={SLOT / 2 + (i - (stock.length - 1) / 2) * step}
          y={SLOT - 13.5}
          size={cube === 'beer' ? 19 : 17}
        />
      ))}
    </g>
  );
}
