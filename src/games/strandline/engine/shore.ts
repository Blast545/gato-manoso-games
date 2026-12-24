// Places on a shore and the pools that run through them. A place is stored
// under the key "column,row", both from 0, counted from the top left.

import { DOWN, HOMES, LEFT, RIGHT, ROW_ZONES, SIZE, UP } from './data';
import type { Creature, Zone } from './data';
import type { Shore } from './types';

export const PLACES: readonly string[] = Array.from(
  { length: SIZE * SIZE },
  (_, i) => `${i % SIZE},${Math.floor(i / SIZE)}`,
);

export const spotOf = (key: string): { column: number; row: number } => {
  const [column, row] = key.split(',').map(Number);
  return { column: column ?? 0, row: row ?? 0 };
};

export const zoneOf = (key: string): Zone => ROW_ZONES[spotOf(key).row] ?? 'deep';

/** The places around each place, with the side they are on. Places off the shore are left out. */
const AROUND: ReadonlyMap<string, readonly { side: number; key: string }[]> = new Map(
  PLACES.map((key) => {
    const { column, row } = spotOf(key);
    const sides = [
      { side: UP, key: `${column},${row - 1}` },
      { side: RIGHT, key: `${column + 1},${row}` },
      { side: DOWN, key: `${column},${row + 1}` },
      { side: LEFT, key: `${column - 1},${row}` },
    ];
    return [key, sides.filter((s) => PLACES.includes(s.key))];
  }),
);

const around = (key: string): readonly { side: number; key: string }[] => AROUND.get(key) ?? [];

/** The places on the four sides of this one. */
export const neighbors = (key: string): string[] => around(key).map((n) => n.key);

const opposite = (side: number): number => (side > 2 ? side >> 2 : side << 2);

export interface Pool {
  places: string[];
  /** Mouths that lead to an empty place. A pool without any is closed for good. */
  open: number;
}

/**
 * All pools. Water runs on where two mouths meet. A mouth against rock or the
 * edge of the shore is simply blocked.
 */
export function poolsOf(shore: Shore): Pool[] {
  const seen = new Set<string>();
  const pools: Pool[] = [];
  for (const start of Object.keys(shore)) {
    if (seen.has(start)) continue;
    seen.add(start);
    const pool: Pool = { places: [start], open: 0 };
    // The list grows while it is walked.
    for (const key of pool.places) {
      const mouths = shore[key]?.mouths ?? 0;
      for (const { side, key: next } of around(key)) {
        if (!(mouths & side)) continue;
        const cell = shore[next];
        if (!cell) pool.open += 1;
        else if (cell.mouths & opposite(side) && !seen.has(next)) {
          seen.add(next);
          pool.places.push(next);
        }
      }
    }
    pools.push(pool);
  }
  return pools;
}

/** Empty places beside the tiles laid so far. */
export const freePlaces = (shore: Shore): string[] =>
  PLACES.filter((k) => !shore[k] && neighbors(k).some((n) => shore[n]));

/** Tiles where this creature can settle. */
export const homesFor = (shore: Shore, creature: Creature): string[] =>
  PLACES.filter((k) => {
    const cell = shore[k];
    return cell && !cell.creature && HOMES[creature].includes(zoneOf(k));
  });
