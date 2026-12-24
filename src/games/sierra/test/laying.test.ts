import { describe, expect, it } from 'vitest';
import { cellsOf, placements, shoreline } from '../engine/actions';
import { SHAPES } from '../engine/data';
import type { Shape } from '../engine/data';
import { startingLand } from '../engine/setup';
import { moved, shifted, turned, waysAt } from '../ui/laying';
import type { Way } from '../ui/laying';

const land = startingLand();

describe.each(Object.keys(SHAPES) as Shape[])('laying a %s', (shape) => {
  const legal = placements(land, shape);
  const text = (w: Way): string => JSON.stringify(w);

  it('can cover every free cell beside the land, only in legal ways', () => {
    for (const cell of shoreline(land)) {
      const ways = waysAt(legal, shape, cell);
      expect(ways.length).toBeGreaterThan(0);
      for (const way of ways) {
        expect(legal).toContain(way.place);
        expect(cellsOf(shape, way.place)[way.by]).toBe(cell);
        for (const next of [turned(ways, way), shifted(ways, way)]) expect(ways).toContain(next);
      }
    }
  });

  it('reaches every way by turning and shifting', () => {
    const ways = waysAt(legal, shape, '2,0');
    const seen = new Set(ways.slice(0, 1));
    for (const way of seen) seen.add(turned(ways, way)).add(shifted(ways, way));
    expect([...seen].map(text).sort()).toEqual(ways.map(text).sort());
  });

  it('keeps its position when moved to another cell where it fits', () => {
    const [way] = waysAt(legal, shape, '2,0');
    if (!way) throw new Error('no way');
    const there = moved(waysAt(legal, shape, '2,-1'), way);
    if (there) expect([there.by, there.place.turn]).toEqual([way.by, way.place.turn]);
  });
});
