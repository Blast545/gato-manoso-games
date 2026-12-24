// Turning taps into a way to lay the piece in hand. The piece hangs on the
// tapped cell by one of its halves and turns around it. Legality comes from
// the engine's list of placements alone.

import type { placements } from '../engine/actions';
import { hexOf, keyOf, neighbor } from '../engine/hex';

export type Placement = ReturnType<typeof placements>[number];

const same = (a: Placement, b: Placement): boolean => a.q === b.q && a.r === b.r && a.turn === b.turn;

export const cellsOf = (a: Placement): [string, string] => [keyOf(a), keyOf(neighbor(a, a.turn))];

/** Cells the piece can hang on. */
export const anchors = (legal: readonly Placement[], shore: readonly string[]): string[] => {
  const reached = new Set(legal.map((a) => keyOf(a)));
  return shore.filter((k) => reached.has(k));
};

/** Every way for the piece to hang on this cell: by its first half, clockwise, then by its second. */
export function waysAt(legal: readonly Placement[], cell: string): Placement[] {
  const at = hexOf(cell);
  const turns = [0, 1, 2, 3, 4, 5];
  const all = [
    ...turns.map((turn): Placement => ({ type: 'place', ...at, turn })),
    ...turns.map((turn): Placement => ({ type: 'place', ...neighbor(at, turn), turn: (turn + 3) % 6 })),
  ];
  return all.filter((a) => legal.some((b) => same(a, b)));
}

/** The next way around, hanging by the same half while there is one. */
export function turned(legal: readonly Placement[], cell: string, now: Placement): Placement {
  const byFirst = keyOf(now) === cell;
  const ways = waysAt(legal, cell).filter((a) => (keyOf(a) === cell) === byFirst);
  return ways[(ways.findIndex((a) => same(a, now)) + 1) % ways.length] ?? now;
}

/** The same two cells with the halves exchanged. */
export const swapped = (a: Placement): Placement => ({
  type: 'place',
  ...neighbor(a, a.turn),
  turn: (a.turn + 3) % 6,
});
