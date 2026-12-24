// What must hold in every position of every game.

import { DECK, INDUSTRIES, LINKS_EACH, MARKETS, TILES, isWild, tileSpec } from '../engine/data';
import { fullDeck } from '../engine/setup';
import { routeOf, spaceOf } from '../engine/queries';
import type { GameState } from '../engine/types';

const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`invariant: ${what}`);
};

export function checkInvariants(s: GameState): void {
  const n = s.players.length;
  const cards = [...s.deck, ...s.discard, ...s.buried, ...s.players.flatMap((p) => p.hand)]
    .filter((c) => !isWild(c))
    .sort();
  check(cards.join() === fullDeck(n).sort().join(), 'every card is somewhere, once');
  check(Object.keys(DECK).length === 25, 'card kinds');

  for (const cube of ['coal', 'iron'] as const) {
    check(s.market[cube] >= 0 && s.market[cube] <= MARKETS[cube].size, `${cube} market in range`);
  }
  s.players.forEach((p, i) => {
    check(p.money >= 0 && Number.isInteger(p.money), 'money is never negative');
    check(p.vp >= 0, 'points are never negative');
    check(p.income >= 0 && p.income <= 99, 'income stays on the track');
    check(p.hand.filter(isWild).length <= 2, 'at most one pair of wild cards');
    const laid = Object.values(s.links).filter((o) => o === i).length;
    check(p.links + laid === LINKS_EACH && p.links >= 0, 'links are conserved');
    for (const industry of INDUSTRIES) {
      const left = p.mat[industry];
      const total = TILES[industry].reduce((sum, t) => sum + t.count, 0);
      const built = Object.values(s.tiles).filter((t) => t.owner === i && t.industry === industry);
      check(left.length + built.length <= total, 'no tile appears from nowhere');
      check(
        left.every((level, k) => k === 0 || level >= (left[k - 1] ?? 0)),
        'the own board is taken from the lowest level up',
      );
    }
  });
  for (const [id, tile] of Object.entries(s.tiles)) {
    const spec = tileSpec(tile.industry, tile.level);
    check(spaceOf(id).accepts.includes(tile.industry), `${tile.industry} fits ${id}`);
    check(tile.stock >= 0, 'stock is never negative');
    const holds = tile.industry === 'brewery' ? 2 : spec.stock;
    check(tile.stock <= holds, 'stock within what the tile holds');
    check(!(tile.flipped && tile.stock > 0), 'a turned tile is empty');
    if (holds > 0 && s.steps.length === 0) check(tile.flipped === (tile.stock === 0), 'an empty tile turns');
    if (s.era === 'rail') check(tile.level > 1 || tile.industry === 'pottery', 'level 1 is gone');
  }
  if (s.era === 'canal') {
    const seats = Object.entries(s.tiles).map(([id, t]) => `${spaceOf(id).place}/${t.owner}`);
    check(new Set(seats).size === seats.length, 'one tile per town and player in the Canal Era');
  }
  for (const id of Object.keys(s.links)) check(routeOf(id).eras.includes(s.era), `${id} in this era`);
}
