// A player's shore. Draws what it is given and reports taps; which places can
// be tapped is decided elsewhere.

import type { JSX, KeyboardEvent } from 'react';
import { DOWN, LEFT, RIGHT, ROW_ZONES, SIZE, UP } from '../engine/data';
import type { Zone } from '../engine/data';
import { PLACES, poolsOf, spotOf, zoneOf } from '../engine/shore';
import type { Cell, Shore } from '../engine/types';
import { Rock } from './art/Rocks';
import type { Look } from './art/Rocks';
import { CREATURE_NAME, ZONE_NAME } from './looks';

const at = (key: string): string => {
  const { column, row } = spotOf(key);
  return `translate(${column * 100 + 50} ${row * 100 + 50})`;
};

const SIDES: readonly [side: number, column: number, row: number][] = [
  [UP, 0, -1],
  [RIGHT, 1, 0],
  [DOWN, 0, 1],
  [LEFT, -1, 0],
];

/** How each tile looks among the others. */
function looksOf(shore: Shore): Map<string, Look> {
  const closed = new Set(poolsOf(shore).flatMap((p) => (p.open === 0 ? p.places : [])));
  return new Map(
    Object.entries(shore).map(([key, cell]) => {
      const { column, row } = spotOf(key);
      let blocked = 0;
      SIDES.forEach(([side, dx, dy], i) => {
        const next = `${column + dx},${row + dy}`;
        const facing = SIDES[(i + 2) % 4]?.[0] ?? 0;
        const other = shore[next];
        if (!PLACES.includes(next) || (other && !(other.mouths & facing))) blocked |= side;
      });
      return [key, { ...cell, blocked, closed: closed.has(key), grain: column * 2 + row }];
    }),
  );
}

const describe = (key: string, cell: Cell): string => {
  const { column, row } = spotOf(key);
  const what = cell.creature ? CREATURE_NAME[cell.creature] : cell.oyster ? 'Pool with an oyster' : 'Pool';
  return `${what}, ${ZONE_NAME[zoneOf(key)].toLowerCase()}, row ${row + 1}, column ${column + 1}`;
};

const WATER: Record<Zone, string> = { spray: '#f6dcae', shallows: '#9adbd3', deep: '#3b8ca8' };

export function Board({
  shore,
  targets,
  ghost,
  recent,
  zones,
  onTap,
}: {
  shore: Shore;
  /** What can be tapped, with a label for each. */
  targets: ReadonlyMap<string, string>;
  /** Where a tile is being laid; it is part of `shore` already. */
  ghost: string | null;
  recent: ReadonlySet<string>;
  /** The zones that matter now: those of the creature in hand. */
  zones: readonly Zone[];
  onTap: (key: string) => void;
}): JSX.Element {
  const looks = looksOf(shore);
  const tap = (key: string): Record<string, unknown> =>
    targets.has(key) || ghost === key
      ? {
          role: 'button',
          tabIndex: 0,
          onClick: () => onTap(key),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTap(key);
            }
          },
        }
      : {};
  return (
    <svg className="board" viewBox="-40 -6 552 512" data-testid="board">
      <clipPath id="shore-edge">
        <rect x="-34" y="0" width="540" height="500" rx="14" />
      </clipPath>
      <g clipPath="url(#shore-edge)">
        {ROW_ZONES.map((zone, row) => (
          <rect key={row} x="-34" y={row * 100} width="540" height="101" fill={WATER[zone]} />
        ))}
        <path d="M-34 100q22-10 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0V112H-34Z" fill="#fff" opacity=".75" />
        <path d="M-34 300q22-9 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0 45 0V309H-34Z" fill="#c9f1ea" opacity=".6" />
      </g>
      {(['spray', 'shallows', 'deep'] as const).map((zone) => {
        const rows = ROW_ZONES.flatMap((z, i) => (z === zone ? [i] : []));
        const middle = ((rows[0] ?? 0) + rows.length / 2) * 100;
        return (
          <text
            key={zone}
            className={`zone zone-${zone}${zones.includes(zone) ? ' on' : ''}`}
            transform={`translate(-17 ${middle}) rotate(-90)`}
            y="7"
          >
            {ZONE_NAME[zone]}
          </text>
        );
      })}
      {PLACES.map((key) => {
        const target = targets.get(key);
        const cell = shore[key];
        const look = looks.get(key);
        if (!cell || !look) {
          return target === undefined ? (
            <path key={key} transform={at(key)} className="empty" d="M-44-44H44V44H-44Z" />
          ) : (
            <g key={key} transform={at(key)} className="open target" aria-label={`Free place: ${ZONE_NAME[zoneOf(key)]}, row ${spotOf(key).row + 1}, column ${spotOf(key).column + 1}`} {...tap(key)}>
              <rect x="-43" y="-43" width="86" height="86" rx="12" />
              <path d="M-10 0H10M0-10V10" />
            </g>
          );
        }
        const text = describe(key, cell);
        const laying = ghost === key;
        return (
          <g
            key={key}
            transform={at(key)}
            className={laying ? 'cell ghost' : target === undefined ? 'cell' : 'cell target'}
            aria-label={laying ? 'Turn the tile' : target ? `${text}: ${target} points` : text}
            {...tap(key)}
          >
            <g className={recent.has(key) ? 'fresh' : undefined}>
              <Rock {...look} />
            </g>
            {target !== undefined && (
              <g className="hint">
                <circle r="25" />
                <text y="9">{target}</text>
              </g>
            )}
          </g>
        );
      })}
      {/* Outlines last, so that no neighbor covers them. */}
      {PLACES.filter((k) => shore[k]).map((key) => (
        <rect
          key={key}
          transform={at(key)}
          x="-49"
          y="-49"
          width="98"
          height="98"
          rx="5"
          className={ghost === key ? 'rim laying' : targets.has(key) ? 'rim offered' : 'rim'}
        />
      ))}
    </svg>
  );
}

/** A small picture of a shore: all of it, or only as much as there are tiles. */
export function MiniShore({ shore, whole = false }: { shore: Shore; whole?: boolean }): JSX.Element {
  const looks = looksOf(shore);
  const spots = Object.keys(shore).map(spotOf);
  const span = (of: number[]): [from: number, size: number] =>
    whole ? [0, SIZE] : [Math.min(...of), Math.max(...of) - Math.min(...of) + 1];
  const [left, width] = span(spots.map((s) => s.column));
  const [top, height] = span(spots.map((s) => s.row));
  return (
    <svg className="mini" viewBox={`${left * 100 - 3} ${top * 100 - 3} ${width * 100 + 6} ${height * 100 + 6}`} aria-hidden="true">
      {whole ? (
        ROW_ZONES.map((zone, row) => (
          <rect key={row} y={row * 100} width={SIZE * 100} height="100" fill={WATER[zone]} />
        ))
      ) : (
        <rect x={left * 100} y={top * 100} width={width * 100} height={height * 100} fill="#f0dcbc" />
      )}
      {[...looks].map(([key, look]) => (
        <g key={key} transform={at(key)}>
          <Rock {...look} />
          <rect x="-49" y="-49" width="98" height="98" className="rim" />
        </g>
      ))}
    </svg>
  );
}
