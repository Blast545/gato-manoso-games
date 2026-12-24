// Chooses a move by its points and by what it makes possible later. Taking is
// judged by the best way to use both the tile and the creature.

import { costOf, current, getLegalActions, placements, withCreature, withTile } from '../engine/actions';
import { CREATURES, SIZE } from '../engine/data';
import type { Creature, Tile } from '../engine/data';
import { scoreShore } from '../engine/scoring';
import type { TideId } from '../engine/scoring';
import { PLACES, homesFor, neighbors, poolsOf, spotOf } from '../engine/shore';
import type { Action, GameState, Shore } from '../engine/types';

/** What a pearl is worth at the start, on top of its point at the end. */
const SPENDING = 0.8;
/** An oyster in a pool that is still open. */
const HOPE = 0.7;
/** Somewhere to put each kind of creature later. */
const ROOM = 0.5;
/** Progress towards a full row or column, when that scores. */
const LINE = 2;
/** With less than this to gain from the strandline, a wave is worth a pearl. */
const MEAGER = 1.5;
/** Ways to lay a tile that are also tried with the creature. */
const WIDTH = 5;

interface Outlook {
  tides: readonly TideId[];
  /** From nearly 1 at the start to 0 in the last round. */
  future: number;
}

const outlook = (s: GameState): Outlook => ({ tides: s.tides, future: 1 - s.round / s.rounds });

const almost = (shore: Shore, by: 'column' | 'row'): number =>
  Array.from({ length: SIZE }, (_, i) => Object.keys(shore).filter((k) => spotOf(k)[by] === i).length)
    .filter((n) => n < SIZE)
    .reduce((sum, n) => sum + (n / SIZE) ** 2, 0);

function worth(shore: Shore, pearls: number, { tides, future }: Outlook): number {
  let value = scoreShore(shore, tides, pearls).total;
  if (future === 0) return value;
  value += future * SPENDING * Math.sqrt(pearls);
  for (const pool of poolsOf(shore)) {
    if (pool.open === 0) continue;
    const oysters = pool.places.filter((k) => shore[k]?.oyster).length;
    value += (Math.min(1, future * 2) * HOPE * oysters) / Math.sqrt(pool.open);
  }
  // The second free home for a kind matters less than the first.
  for (const c of CREATURES) value += future * ROOM * Math.sqrt(homesFor(shore, c).length);
  if (tides.includes('breakwater')) value += Math.min(1, future * 2) * LINE * almost(shore, 'row');
  if (tides.includes('stacks')) value += Math.min(1, future * 2) * LINE * almost(shore, 'column');
  if (tides.includes('blowholes')) {
    for (const k of PLACES) {
      if (shore[k]) continue;
      const around = neighbors(k);
      const missing = around.filter((n) => !shore[n]).length;
      if (missing === 1) value += Math.min(1, future * 3);
    }
  }
  return value;
}

const best = <T>(items: readonly T[], value: (item: T) => number): { item: T; value: number } | null => {
  let top: { item: T; value: number } | null = null;
  for (const item of items) {
    const v = value(item);
    if (!top || v > top.value) top = { item, value: v };
  }
  return top;
};

type Settle = Extract<Action, { type: 'settle' | 'release' }>;

function bestHome(shore: Shore, creature: Creature, pearls: number, view: Outlook): { item: Settle; value: number } {
  const release: Settle = { type: 'release' };
  const homes = homesFor(shore, creature).map((at): Settle => ({ type: 'settle', at }));
  const value = (a: Settle): number =>
    worth(a.type === 'settle' ? withCreature(shore, creature, a.at) : shore, pearls, view);
  return best([...homes, release], value) ?? { item: release, value: value(release) };
}

/** The most promising ways to lay a tile, without looking at the creature. */
const goodPlaces = (shore: Shore, tile: Tile, pearls: number, view: Outlook) =>
  placements(shore, tile)
    .map((place) => {
      const laid = withTile(shore, tile, place);
      return { place, shore: laid.shore, found: laid.pearls, value: worth(laid.shore, pearls + laid.pearls, view) };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, WIDTH);

export function chooseAction(s: GameState): Action {
  const { shore, pearls } = current(s);
  const view = outlook(s);
  const legal = getLegalActions(s);
  let choice: Action | undefined;
  switch (s.phase) {
    case 'take': {
      const places = s.tiles.map((tile) => goodPlaces(shore, tile, pearls, view));
      const top = best(legal, (a) => {
        const creature = a.type === 'take' ? s.creatures[a.creature] : undefined;
        if (a.type !== 'take' || !creature) return -Infinity;
        const left = pearls - costOf(a.tile, a.creature);
        return Math.max(
          ...(places[a.tile] ?? []).map((p) => bestHome(p.shore, creature, left + p.found, view).value),
        );
      });
      choice = top?.item;
      const meager = top && top.value - worth(shore, pearls, view) < MEAGER;
      if (meager && pearls > 1 && view.future > 0) choice = { type: 'wave' };
      break;
    }
    case 'place': {
      const { tile, creature } = s;
      if (!tile || !creature) break;
      choice = best(goodPlaces(shore, tile, pearls, view), (p) =>
        bestHome(p.shore, creature, pearls + p.found, view).value,
      )?.item.place;
      break;
    }
    case 'settle':
      if (s.creature) choice = bestHome(shore, s.creature, pearls, view).item;
      break;
  }
  choice ??= legal[0];
  if (!choice) throw new Error('no legal action');
  return choice;
}
