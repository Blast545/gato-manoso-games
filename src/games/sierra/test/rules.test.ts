import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions, homesFor, placements } from '../engine/actions';
import { ANIMALS, HABITATS, ROUNDS, allPieces, residents } from '../engine/data';
import type { Animal, Habitat } from '../engine/data';
import { distance, neighbors } from '../engine/hex';
import { GOALS, animalPoints, scoreLand, winners } from '../engine/scoring';
import type { Goals } from '../engine/scoring';
import { createInitialState } from '../engine/setup';
import { newTable, play, rewind } from '../engine/table';
import type { GameState, Land } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { rules } from '../rules';
import { configFor } from './selfplay';

function landOf(cells: Record<string, string>): Land {
  return Object.fromEntries(
    Object.entries(cells).map(([key, text]) => {
      const [habitat, animal] = text.split(' ');
      return [key, { habitat: habitat as Habitat, den: null, animal: (animal as Animal) ?? null }];
    }),
  );
}

const position = (players = 2): GameState => ({ ...createInitialState(configFor(players, 7), 7), first: 0, chooser: 0 });
const goalsOf = (n: number): Goals => ({ condor: n, puma: n, toucan: n, capybara: n, flamingo: n });

describe('goals', () => {
  for (const animal of ANIMALS) {
    GOALS[animal].forEach((goal, i) => {
      it(`${goal.name}: the example scores what it says`, () => {
        const land = landOf(goal.example.cells);
        expect(animalPoints(land, animal, goalsOf(i))).toBe(goal.example.points);
        for (const cell of Object.values(land)) {
          if (cell.animal) expect(residents(cell.habitat as Habitat)).toContain(cell.animal);
        }
      });
    });
  }

  const points = (animal: Animal, goal: number, cells: Record<string, string>): number =>
    animalPoints(landOf(cells), animal, goalsOf(goal));

  it('stop at their limits', () => {
    const ring = (what: string): Record<string, string> =>
      Object.fromEntries(neighbors('0,0').map((k) => [k, what]));
    expect(points('condor', 0, { ...ring('forest'), '0,0': 'peaks condor' })).toBe(4);
    expect(points('condor', 1, { '0,0': 'peaks condor' })).toBe(3);
    expect(points('condor', 2, { '0,0': 'peaks condor', '14,0': 'peaks condor' })).toBe(12);
    expect(points('puma', 0, { '0,0': 'peaks puma', '9,0': 'peaks puma' })).toBe(8);
    expect(points('puma', 0, { '0,0': 'peaks puma' })).toBe(4);
    expect(points('puma', 2, { ...ring('forest'), '0,0': 'forest puma', '2,0': 'forest' })).toBe(6);
    expect(points('capybara', 0, { ...ring('lagoon capybara') })).toBe(14);
    expect(points('capybara', 2, { ...ring('lagoon'), '0,0': 'grassland capybara' })).toBe(4);
    expect(points('flamingo', 1, { ...ring('lagoon flamingo'), '0,0': 'lagoon' })).toBe(18);
  });

  it('Pool party: guests count per lagoon, and only where a capybara bathes', () => {
    const shared = { '1,0': 'grassland toucan', '0,0': 'lagoon capybara', '2,0': 'lagoon capybara' };
    expect(points('capybara', 1, shared)).toBe(4);
    expect(points('capybara', 1, { ...shared, '2,0': 'lagoon flamingo' })).toBe(2);
  });

  it('count nothing without animals', () => {
    for (const animal of ANIMALS) for (const g of [0, 1, 2]) expect(points(animal, g, { '0,0': 'lagoon' })).toBe(0);
  });
});

describe('score', () => {
  it('adds the largest area of each habitat, the smallest of those again, and half the fireflies', () => {
    const land = landOf({
      '0,0': 'forest', '1,0': 'forest', '3,0': 'forest', '0,1': 'peaks', '1,1': 'lagoon', '2,1': 'lagoon',
      '0,2': 'canyon', '0,3': 'canyon', '1,2': 'grassland', '2,2': 'grassland',
    });
    const score = scoreLand(land, goalsOf(0), 5);
    expect(score.habitats).toEqual({ peaks: 1, forest: 2, grassland: 2, lagoon: 2, canyon: 2 });
    expect([score.balance, score.fireflies, score.total]).toEqual([1, 2, 12]);
  });

  it('breaks ties by balance, and shares what is still tied', () => {
    const s = scoreLand({}, goalsOf(0), 0);
    expect(winners([{ ...s, total: 9 }, { ...s, total: 9, balance: 2 }, { ...s, total: 8, balance: 5 }])).toEqual([1]);
    expect(winners([s, s])).toEqual([0, 1]);
  });
});

describe('pieces', () => {
  it('are 80, with every habitat and every den equally often', () => {
    const halves = allPieces().flat();
    expect(halves).toHaveLength(160);
    for (const h of HABITATS) {
      expect(halves.filter((x) => x.habitat === h)).toHaveLength(32);
      for (const a of residents(h)) {
        expect(halves.filter((x) => x.habitat === h && x.den === a)).toHaveLength(3);
      }
    }
    expect(HABITATS.map((h) => residents(h).length)).toEqual([2, 2, 2, 2, 2]);
  });
});

describe('a turn', () => {
  it('takes a pair, lays it, settles the animal and ends', () => {
    let s = position();
    const [lot, next] = s.lots;
    s = applyAction(s, { type: 'take', piece: 0, animal: 0 });
    expect([s.piece, s.animal, s.lots.length]).toEqual([lot?.piece, lot?.animal, 3]);
    s = applyAction(s, { type: 'place', q: 1, r: -1, turn: 5 });
    expect(s.players[0]?.land['2,-2']?.habitat).toBe(lot?.piece[1].habitat);
    const at = homesFor(s.players[0]?.land ?? {}, s.animal as Animal)[0] as string;
    s = applyAction(s, { type: 'settle', at });
    expect(s.players[0]?.land[at]?.animal).toBe(lot?.animal);
    s = applyAction(s, { type: 'endTurn' });
    expect([s.chooser, s.phase, s.lots.length]).toEqual([1, 'take', 4]);
    // The next pair is now at the front, and a firefly has joined it.
    expect(s.lots[0]).toEqual({ ...next, fireflies: 1 });
  });

  it('charges a firefly for land and an animal from different pairs', () => {
    const s = position();
    s.lots.forEach((l, i) => (l.fireflies = i === 1 ? 1 : 0));
    const after = applyAction(s, { type: 'take', piece: 1, animal: 2 });
    expect([after.piece, after.animal]).toEqual([s.lots[1]?.piece, s.lots[2]?.animal]);
    // One paid, one found on the pair the land came from.
    expect(after.players[0]?.fireflies).toBe(1);
    expect(after.lots[1]).toEqual({ ...s.lots[2], animal: s.lots[1]?.animal });
    const broke = { ...s, players: s.players.map((p) => ({ ...p, fireflies: 0 })) };
    expect(getLegalActions(broke)).toHaveLength(4);
    expect(() => applyAction(broke, { type: 'take', piece: 1, animal: 2 })).toThrow();
  });

  it('lays land only on free cells that touch the rest', () => {
    const s = { ...position(), phase: 'place' as const, piece: allPieces()[0] ?? null };
    // Next to the camp's gap, far away, and on top of the camp.
    expect(() => applyAction(s, { type: 'place', q: 1, r: -1, turn: 5 })).not.toThrow();
    expect(() => applyAction(s, { type: 'place', q: 5, r: 0, turn: 0 })).toThrow();
    expect(() => applyAction(s, { type: 'place', q: 0, r: 0, turn: 5 })).toThrow();
    expect(() => applyAction(s, { type: 'place', q: 1, r: -1, turn: 3 })).toThrow();
    // One half may reach the camp for both.
    expect(() => applyAction(s, { type: 'place', q: 3, r: 0, turn: 3 })).not.toThrow();
    const all = placements(s.players[0]?.land ?? {});
    expect(new Set(all.map((a) => JSON.stringify(a))).size).toBe(all.length);
  });

  it('pays a firefly for a den once, and only to its own kind', () => {
    const s = { ...position(), phase: 'settle' as const, animal: 'puma' as const };
    const land = s.players[0]?.land as Land;
    land['1,0'] = { habitat: 'forest', den: 'puma', animal: null };
    const after = applyAction(s, { type: 'settle', at: '1,0' });
    expect(after.players[0]?.fireflies).toBe(2);
    expect(after.players[0]?.land['1,0']).toEqual({ habitat: 'forest', den: null, animal: 'puma' });
    const toucan = applyAction({ ...s, animal: 'toucan' }, { type: 'settle', at: '1,0' });
    expect(toucan.players[0]?.fireflies).toBe(1);
  });

  it('moves one animal per turn for a firefly', () => {
    const s = { ...position(), phase: 'end' as const };
    const p = s.players[0];
    if (!p) throw new Error();
    p.fireflies = 2;
    p.land['1,0'] = { habitat: 'forest', den: null, animal: 'toucan' };
    const after = applyAction(s, { type: 'move', from: '1,0', to: '0,1' });
    expect(after.players[0]?.land['0,1']?.animal).toBe('toucan');
    expect(after.players[0]?.land['1,0']?.animal).toBeNull();
    expect(after.players[0]?.fireflies).toBe(1);
    expect(getLegalActions(after)).toEqual([{ type: 'endTurn' }]);
  });

  it('can be taken back until it ends', () => {
    const start = newTable(configFor(1, 3));
    const taken = play(start, { type: 'take', piece: 2, animal: 2 }, null);
    expect(taken.trail.states).toHaveLength(1);
    expect(rewind(taken, 0)).toEqual(start);
    let t = play(taken, placements(taken.state.players[0]?.land ?? {})[0] as never, null);
    t = play(t, { type: 'release' }, null);
    t = play(t, { type: 'endTurn' }, null);
    expect(t.trail.states).toHaveLength(0);
  });
});

describe('the trail', () => {
  const skipTurn = (s: GameState): GameState => {
    const place = placements(s.players[s.chooser]?.land ?? {})[0];
    if (!place) throw new Error('no room');
    const steps = [{ type: 'take', piece: 3, animal: 3 }, place, { type: 'release' }, { type: 'endTurn' }] as const;
    return steps.reduce<GameState>(applyAction, s);
  };

  it('keeps a firefly on the front pair in company, and sends the pair away when alone', () => {
    const two = skipTurn(skipTurn(position()));
    expect(two.lots.map((l) => l.fireflies)).toEqual([1, 0, 0, 0]);
    const start = position(1);
    const once = skipTurn(start);
    expect(once.lots[0]).toEqual({ ...start.lots[0], fireflies: 1 });
    expect(skipTurn(once).lots[0]?.piece).toEqual(start.lots[1]?.piece);
  });

  it('never shows four of the same animal', () => {
    const s = position();
    s.lots.forEach((l) => (l.animal = 'puma'));
    s.bag = [...s.bag.filter((a) => a !== 'puma'), 'puma'];
    s.lots[3] = { ...(s.lots[3] as GameState['lots'][number]), animal: 'condor' };
    expect(new Set(skipTurn(s).lots.map((l) => l.animal)).size).toBeGreaterThan(1);
  });
});

describe('a game', () => {
  it('starts with the same land for all and one goal per animal', () => {
    const s = createInitialState(configFor(4, 11), 11);
    expect(s.players.every((p) => Object.keys(p.land).length === 6)).toBe(true);
    expect(Object.keys(s.goals)).toEqual([...ANIMALS]);
    expect(ROUNDS * 4 + 4).toBeLessThanOrEqual(80);
    expect(distance('0,0', '2,-1')).toBe(2);
  });

  it('hides what comes next, and the seed', () => {
    const s = createInitialState(configFor(2, 11), 11);
    const view = rules.view(s, 0);
    expect(view.config.seed).toBe(0);
    expect(view.rng).not.toBe(s.rng);
    expect(view.stack).not.toEqual(s.stack);
    expect(view.stack.map((p) => JSON.stringify(p)).sort()).toEqual(s.stack.map((p) => JSON.stringify(p)).sort());
    // The order shown does not depend on the real one.
    const other = { ...s, stack: [...s.stack].reverse(), bag: [...s.bag].reverse(), rng: 1 };
    expect(getVisibleState(other)).toEqual(getVisibleState(s));
    expect(getLegalActions(view)).toEqual(getLegalActions(s));
  });
});
