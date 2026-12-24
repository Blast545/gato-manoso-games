// Turning taps into a way to lay the piece in hand. The piece hangs on the
// tapped cell by one of its hexagons and turns around it. Legality comes from
// the engine's list of placements alone.

import { cellsOf } from '../engine/actions';
import type { Place } from '../engine/actions';
import type { Shape } from '../engine/data';

export interface Way {
  place: Place;
  /** Which hexagon of the piece lies on the tapped cell. */
  by: number;
}

/** Every way for the piece to cover this cell: by its first hexagon, clockwise, then by the next. */
export function waysAt(legal: readonly Place[], shape: Shape, cell: string): Way[] {
  return legal
    .flatMap((place) => {
      const by = cellsOf(shape, place).indexOf(cell);
      return by < 0 ? [] : [{ place, by }];
    })
    .sort((a, b) => a.by - b.by || a.place.turn - b.place.turn);
}

/** The first of these after `now` when going around in circles, or `now` if it is the only one. */
function after(ways: readonly Way[], now: Way, order: (w: Way) => number): Way {
  const sorted = [...ways].sort((a, b) => order(a) - order(b));
  return sorted.find((w) => order(w) > order(now)) ?? sorted[0] ?? now;
}

/** The next way around on the same hexagon; when it cannot turn there, on any. */
export function turned(ways: readonly Way[], now: Way): Way {
  const same = ways.filter((w) => w.by === now.by);
  return same.length > 1
    ? after(same, now, (w) => w.place.turn)
    : after(ways, now, (w) => w.by * 6 + w.place.turn);
}

/** Hang the piece by its next hexagon, turned as little as possible. */
export function shifted(ways: readonly Way[], now: Way): Way {
  const by = after(ways, now, (w) => w.by).by;
  const there = ways.filter((w) => w.by === by);
  return there.find((w) => w.place.turn === now.place.turn) ?? there[0] ?? now;
}

/** Move the piece to another cell the way it is, if it fits there. */
export const moved = (ways: readonly Way[], now: Way): Way | undefined =>
  ways.find((w) => w.by === now.by && w.place.turn === now.place.turn);
