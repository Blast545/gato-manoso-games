import { describe, expect, it } from 'vitest';
import { placements, shoreline } from '../engine/actions';
import { startingLand } from '../engine/setup';
import { anchors, cellsOf, swapped, turned, waysAt } from '../ui/laying';

const land = startingLand();
const legal = placements(land);
const isLegal = (a: object): boolean => legal.some((b) => JSON.stringify(b) === JSON.stringify(a));

describe('laying a piece', () => {
  it('offers every free cell beside the land, and only legal ways', () => {
    const cells = anchors(legal, shoreline(land));
    expect(cells).toHaveLength(12);
    for (const cell of cells) {
      const ways = waysAt(legal, cell);
      expect(ways.length).toBeGreaterThan(0);
      for (const way of ways) {
        expect(isLegal(way)).toBe(true);
        expect(cellsOf(way)).toContain(cell);
        expect(isLegal(swapped(way))).toBe(true);
        expect(cellsOf(swapped(way))).toEqual(cellsOf(way).reverse());
      }
    }
  });

  it('turns through every way around a cell, on either half', () => {
    for (const start of [waysAt(legal, '2,0')[0], waysAt(legal, '2,0').at(-1)]) {
      if (!start) throw new Error('no way');
      const seen = new Set([JSON.stringify(start)]);
      for (let way = turned(legal, '2,0', start); !seen.has(JSON.stringify(way)); way = turned(legal, '2,0', way)) {
        seen.add(JSON.stringify(way));
      }
      expect(seen.size).toBe(waysAt(legal, '2,0').length / 2);
    }
  });
});
