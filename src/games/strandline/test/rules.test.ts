import { describe, expect, it } from 'vitest';
import { applyAction, costOf, gain, getLegalActions, turnsOf, withTile } from '../engine/actions';
import { CREATURES, DOWN, LEFT, RIGHT, UP, allTiles, turnedMouths } from '../engine/data';
import { CREATURE_GOALS, TIDES, TIDE_GROUPS, scoreShore, shoreFrom, winners } from '../engine/scoring';
import type { Goal, Score, TideId } from '../engine/scoring';
import { createInitialState } from '../engine/setup';
import { homesFor, poolsOf } from '../engine/shore';
import { newTable, play, rewind } from '../engine/table';
import type { Action, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { configFor } from './selfplay';

const start = (players = 2, seed = 1): GameState => createInitialState(configFor(players, seed), seed);
const first = (s: GameState, type: Action['type']): Action => {
  const action = getLegalActions(s).find((a) => a.type === type);
  if (!action) throw new Error(`no ${type}`);
  return action;
};
const run = (s: GameState, ...types: Action['type'][]): GameState =>
  types.reduce((state, type) => applyAction(state, first(state, type)), s);

describe('goals', () => {
  it.each(CREATURES)('the example of %s gives what it says', (c) => {
    const { shore, points } = CREATURE_GOALS[c].example;
    expect(scoreShore(shore, [], 0).creatures[c]).toBe(points);
  });
  it.each(Object.keys(TIDES) as TideId[])('the example of %s gives what it says', (t) => {
    const { shore, points }: Goal['example'] = TIDES[t].example;
    expect(scoreShore(shore, [t], 0).tides).toEqual([points]);
  });
  it('every tide card is in one group', () => {
    expect(TIDE_GROUPS.flat().sort()).toEqual(Object.keys(TIDES).sort());
  });
  it('two octopuses in one pool give nothing, and in two pools both count', () => {
    const together = shoreFrom({ '0,3': 'r octopus', '1,3': 'l octopus' });
    const apart = shoreFrom({ '0,3': 'l octopus', '1,3': 'r octopus' });
    expect(scoreShore(together, [], 0).creatures.octopus).toBe(0);
    expect(scoreShore(apart, [], 0).creatures.octopus).toBe(4);
  });
  it('a corner between tiles is a blowhole too', () => {
    expect(scoreShore(shoreFrom({ '1,0': 'd', '0,1': 'r' }), ['blowholes'], 0).tides).toEqual([2]);
  });
  it('pearls are points and break ties', () => {
    expect(scoreShore({}, [], 3).total).toBe(3);
    const score = (total: number, pearls: number): Score => ({ ...scoreShore({}, [], 0), total, pearls });
    expect(winners([score(50, 1), score(50, 2), score(49, 9)])).toEqual([1]);
    expect(winners([score(50, 2), score(50, 2)])).toEqual([0, 1]);
  });
});

describe('pools', () => {
  it('join only where two mouths meet', () => {
    const pools = poolsOf(shoreFrom({ '0,0': 'r', '1,0': 'lr', '2,0': 'd' }));
    expect(pools.map((p) => p.places.length).sort()).toEqual([1, 2]);
  });
  it('are open only towards empty places', () => {
    const open = (cells: Record<string, string>): number[] => poolsOf(shoreFrom(cells)).map((p) => p.open);
    expect(open({ '0,0': 'ul' })).toEqual([0]);
    expect(open({ '0,0': 'rd' })).toEqual([2]);
    expect(open({ '0,0': 'r', '1,0': 'd' })).toEqual([0, 1]);
  });
  it('a ring of tiles is one pool', () => {
    const [pool, ...more] = poolsOf(shoreFrom({ '0,0': 'rd', '1,0': 'ld', '0,1': 'ur', '1,1': 'ul' }));
    expect(pool).toMatchObject({ open: 0 });
    expect(pool?.places).toHaveLength(4);
    expect(more).toEqual([]);
  });
  it('pay for each oyster when they close, several at once if need be', () => {
    const shore = shoreFrom({ '0,0': 'r', '2,0': 'l', '1,1': 'u' });
    for (const cell of Object.values(shore)) cell.oyster = true;
    const lay = (mouths: number, oyster: boolean): number =>
      withTile(shore, { mouths, oyster }, { type: 'place', at: '1,0', turn: 0 }).pearls;
    expect(lay(UP, false)).toBe(3);
    expect(lay(UP, true)).toBe(4);
    expect(lay(RIGHT | DOWN | LEFT, true)).toBe(4);
  });
});

describe('tiles', () => {
  it('turn clockwise', () => {
    expect(turnedMouths(UP, 1)).toBe(RIGHT);
    expect(turnedMouths(LEFT, 1)).toBe(UP);
    expect(turnedMouths(UP | RIGHT, 2)).toBe(DOWN | LEFT);
  });
  it('offer only turns that look different', () => {
    const turns = (mouths: number): number => turnsOf({ mouths, oyster: false }).length;
    expect([UP, UP | DOWN, UP | RIGHT, UP | RIGHT | DOWN, 15].map(turns)).toEqual([4, 2, 4, 4, 1]);
  });
  it('are 84, a third with an oyster', () => {
    expect(allTiles()).toHaveLength(84);
    expect(allTiles().filter((t) => t.oyster)).toHaveLength(28);
  });
});

describe('a turn', () => {
  it('taking costs a pearl for every tile between the two', () => {
    expect([0, 1, 2, 3, 4].map((creature) => costOf(1, creature))).toEqual([1, 0, 0, 1, 2]);
    const s = start();
    const takes = getLegalActions(s).filter((a) => a.type === 'take');
    expect(takes.every((a) => costOf(a.tile, a.creature) <= 1)).toBe(true);
    // Eight pairs touch and six have one tile between them.
    expect(takes).toHaveLength(14);
    const after = applyAction(s, { type: 'take', tile: 1, creature: 3 });
    expect(after.players[s.chooser]?.pearls).toBe(0);
    expect(after.creature).toBe(s.creatures[3]);
    expect(after.tile).toEqual(s.tiles[1]);
    expect(() => applyAction(s, { type: 'take', tile: 0, creature: 4 })).toThrow('illegal');
  });
  it('the strandline closes up and fills from its end', () => {
    const s = start();
    const after = run(applyAction(s, { type: 'take', tile: 1, creature: 1 }), 'place', 'release', 'endTurn');
    expect(after.tiles.slice(0, 3)).toEqual([s.tiles[0], s.tiles[2], s.tiles[3]]);
    expect(after.creatures.slice(0, 4)).toEqual([0, 2, 3, 4].map((i) => s.creatures[i]));
    expect(after.tiles).toHaveLength(4);
    expect(after.creatures).toHaveLength(5);
  });
  it('alone, the sea also takes what is at the front', () => {
    const s = start(1);
    const after = run(applyAction(s, { type: 'take', tile: 1, creature: 1 }), 'place', 'release', 'endTurn');
    expect(after.tiles.slice(0, 2)).toEqual([s.tiles[2], s.tiles[3]]);
    expect(after.creatures.slice(0, 3)).toEqual([2, 3, 4].map((i) => s.creatures[i]));
  });
  it('a wave replaces everything for a pearl', () => {
    const s = start();
    const after = applyAction(s, { type: 'wave' });
    expect(after.players[s.chooser]?.pearls).toBe(0);
    expect(after.stack.slice(0, 4)).toEqual(s.tiles);
    expect(after.phase).toBe('take');
    expect(getLegalActions(after).some((a) => a.type === 'wave')).toBe(false);
  });
  it('creatures settle only where they live, one to a tile', () => {
    const shore = shoreFrom({ '0,0': 'd', '0,1': 'ud crab', '0,2': 'ud', '0,3': 'ud', '0,4': 'u' });
    expect(CREATURES.map((c) => homesFor(shore, c).length)).toEqual([2, 2, 3, 2, 4]);
  });
  it('hints count the pearls of a pool that closes', () => {
    const s = start(1);
    s.phase = 'place';
    s.tides = [];
    s.tile = { mouths: UP, oyster: true };
    s.creature = 'crab';
    expect(gain(s, { type: 'place', at: '2,1', turn: 0 })).toBe(0);
    expect(gain(s, { type: 'place', at: '2,1', turn: 1 })).toBe(0);
    s.players[0] = { shore: shoreFrom({ '1,0': 'd' }), pearls: 0 };
    expect(gain(s, { type: 'place', at: '0,0', turn: 0 })).toBe(1);
  });
});

describe('undo and hidden things', () => {
  it('goes back to the start of the turn, or to the last wave', () => {
    let table = newTable(configFor(1, 3));
    const begin = table.state;
    for (const type of ['take', 'place', 'settle'] as const) {
      const legal = getLegalActions(table.state);
      table = play(table, legal.find((a) => a.type === type) ?? (legal[0] as Action), null);
    }
    expect(table.trail.states).toHaveLength(3);
    expect(rewind(table, 0)?.state).toEqual(begin);
    const waved = play(newTable(configFor(1, 3)), { type: 'wave' }, null);
    expect(waved.trail).toEqual({ states: [], sealed: true });
  });
  it('a view shows neither the seed nor the order of what is to come', () => {
    const s = start(2, 77);
    const view = getVisibleState(s);
    expect(view.config.seed).toBe(0);
    expect(view.rng).not.toBe(s.rng);
    expect(view.stack).not.toEqual(s.stack);
    expect([...view.bag].sort()).toEqual([...s.bag].sort());
    const other = { ...s, stack: [...s.stack].reverse(), bag: [...s.bag].reverse(), rng: 5 };
    expect(getVisibleState(other)).toEqual(view);
  });
});
