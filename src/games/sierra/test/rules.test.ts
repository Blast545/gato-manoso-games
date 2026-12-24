import { describe, expect, it } from 'vitest';
import { applyAction, cellsOf, crowds, getLegalActions, homesFor, placements } from '../engine/actions';
import type { Place } from '../engine/actions';
import { ANIMALS, HABITATS, ROUNDS, SHAPES, allPieces, residents } from '../engine/data';
import type { Animal, Habitat, Shape } from '../engine/data';
import { distance, neighbors } from '../engine/hex';
import { GOALS, LEAD, animalPoints, groups, rivalsOf, scoreLand, standings, winners } from '../engine/scoring';
import type { Goals, Rivals } from '../engine/scoring';
import { createInitialState } from '../engine/setup';
import { newTable, play, rewind } from '../engine/table';
import type { GameConfig, GameState, Land, Player } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { rules } from '../rules';
import { checkInvariants, configFor } from './selfplay';

function landOf(cells: Record<string, string>): Land {
  return Object.fromEntries(
    Object.entries(cells).map(([key, text]) => {
      const [habitat, animal] = text.split(' ');
      return [key, { habitat: habitat as Habitat, homes: [], den: null, animal: (animal as Animal) ?? null }];
    }),
  );
}

const position = (players = 2, pieces?: GameConfig['pieces']): GameState => ({
  ...createInitialState(configFor(players, 7, pieces), 7),
  first: 0,
  chooser: 0,
});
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
    expect(points('capybara', 2, { ...ring('lagoon'), '0,0': 'grassland capybara' })).toBe(6);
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
  const land = landOf({
    '0,0': 'forest', '1,0': 'forest', '3,0': 'forest', '0,1': 'peaks', '1,1': 'lagoon', '2,1': 'lagoon',
    '0,2': 'canyon', '0,3': 'canyon', '1,2': 'grassland', '2,2': 'grassland',
  });

  it('adds the largest area of each habitat, what they lead by, and the fireflies', () => {
    const rivals: Rivals = { peaks: 0, forest: 2, grassland: 3, lagoon: 1, canyon: 7 };
    const score = scoreLand(land, goalsOf(0), 5, rivals);
    expect(score.habitats).toEqual({ peaks: 1, forest: 2, grassland: 2, lagoon: 2, canyon: 2 });
    expect(score.leads).toEqual({ peaks: LEAD, forest: 1, grassland: 0, lagoon: LEAD, canyon: 0 });
    expect([score.fireflies, score.total]).toEqual([5, 9 + 2 * LEAD + 1 + 5]);
  });

  it('compares areas with all other players, or with a fixed size alone', () => {
    const s = position(3);
    s.players.forEach((p, i) => (p.land = i === 1 ? land : landOf({ '0,0': 'forest', '1,0': 'forest', '0,1': 'forest' })));
    expect(standings(s).map((x) => x.leads?.forest)).toEqual([1, 0, 1]);
    expect(standings(s).map((x) => x.leads?.canyon)).toEqual([0, LEAD, 0]);
    expect(rivalsOf(position(1), 0)?.forest).toBe(7);
  });

  it('counts the smallest area again and half the fireflies in the first edition', () => {
    const score = scoreLand(land, goalsOf(0), 5, null);
    expect([score.balance, score.fireflies, score.total]).toEqual([1, 2, 12]);
  });

  it('breaks ties by fireflies, once by balance, and shares what is still tied', () => {
    const now = scoreLand({}, goalsOf(0), 0, rivalsOf(position(), 0));
    expect(winners([{ ...now, total: 9, fireflies: 1 }, { ...now, total: 9 }, { ...now, fireflies: 9 }])).toEqual([0]);
    const s = scoreLand({}, goalsOf(0), 0, null);
    expect(winners([{ ...s, total: 9 }, { ...s, total: 9, balance: 2 }, { ...s, total: 8, balance: 5 }])).toEqual([1]);
    expect(winners([s, s])).toEqual([0, 1]);
  });
});

describe('pieces', () => {
  it('are 60, with habitats, homes and dens shared out evenly', () => {
    const pieces = allPieces();
    expect(pieces).toHaveLength(60);
    const tiles = pieces.flatMap((p) => p.tiles);
    const count = (test: (t: (typeof tiles)[number]) => boolean): number => tiles.filter(test).length;
    for (const h of HABITATS) {
      expect(count((t) => t.habitat === h)).toBe(36);
      for (const a of residents(h)) expect(count((t) => t.habitat === h && t.homes.includes(a))).toBe(24);
    }
    for (const a of ANIMALS) expect(Math.abs(count((t) => t.den === a) - 6)).toBeLessThanOrEqual(1);
    for (const { shape, tiles } of pieces) {
      expect(shape).toBe('clover');
      expect(tiles.map((t) => t.homes.length).sort()).toEqual([1, 1, 2]);
      expect(tiles.every((t) => t.homes.every((a) => residents(t.habitat).includes(a)))).toBe(true);
      expect(groups(cellsOf(shape, { q: 0, r: 0, turn: 0 }))).toHaveLength(1);
    }
  });
});

const first = (s: GameState): Place => placements(s.players[s.chooser]?.land ?? {}, s.piece?.shape ?? 'row')[0] as Place;

describe('a turn', () => {
  it('takes land and two animals, lays it, settles both and ends', () => {
    let s = position();
    const [lot, next] = s.lots;
    if (!lot) throw new Error('no trail');
    s = applyAction(s, { type: 'take', piece: 0, animal: 0 });
    expect([s.piece, s.animals, s.lots.length]).toEqual([lot.piece, lot.animals, 3]);
    const place = first(s);
    s = applyAction(s, place);
    const cells = cellsOf(lot.piece.shape, place);
    expect(cells.map((k) => s.players[0]?.land[k]?.habitat)).toEqual(lot.piece.tiles.map((t) => t.habitat));
    const animal = s.animals[1] as Animal;
    const at = homesFor(s.players[0]?.land ?? {}, animal)[0] as string;
    s = applyAction(s, { type: 'settle', at, animal });
    expect(s.players[0]?.land[at]?.animal).toBe(animal);
    expect([s.phase, s.animals]).toEqual(['settle', [lot.animals[0]]]);
    s = applyAction(s, { type: 'release', animal: lot.animals[0] as Animal });
    expect([s.phase, s.released]).toEqual(['end', [lot.animals[0]]]);
    s = applyAction(s, { type: 'endTurn' });
    expect([s.chooser, s.phase, s.lots.length]).toEqual([1, 'take', 4]);
    expect(s.lots[0]).toEqual(next);
  });

  it('settles an animal only on its picture', () => {
    const s = { ...position(), phase: 'settle' as const, animals: ['puma' as const] };
    const land = s.players[0]?.land as Land;
    land['1,0'] = { habitat: 'forest', homes: ['toucan'], den: null, animal: null };
    expect(() => applyAction(s, { type: 'settle', at: '1,0', animal: 'puma' })).toThrow();
    land['1,0'] = { habitat: 'forest', homes: ['puma', 'toucan'], den: null, animal: null };
    expect(() => applyAction(s, { type: 'settle', at: '1,0', animal: 'puma' })).not.toThrow();
    expect(() => applyAction(s, { type: 'settle', at: '1,0', animal: 'toucan' })).toThrow();
    land['1,0'] = { ...land['1,0'], animal: 'toucan' };
    expect(() => applyAction(s, { type: 'settle', at: '1,0', animal: 'puma' })).toThrow();
  });

  it('charges a firefly for land and an animal from different pairs', () => {
    const s = position();
    s.lots.forEach((l, i) => (l.fireflies = i === 1 ? 1 : 0));
    const after = applyAction(s, { type: 'take', piece: 1, animal: 2 });
    expect([after.piece, after.animals]).toEqual([s.lots[1]?.piece, s.lots[2]?.animals]);
    // One paid, one found on the pair the land came from.
    expect(after.players[0]?.fireflies).toBe(1);
    expect(after.lots[1]).toEqual({ ...s.lots[2], animals: s.lots[1]?.animals });
    const broke = { ...s, players: s.players.map((p) => ({ ...p, fireflies: 0 })) };
    expect(getLegalActions(broke).filter((a) => a.type !== 'disperse')).toHaveLength(4);
    expect(() => applyAction(broke, { type: 'take', piece: 1, animal: 2 })).toThrow();
  });

  it('lays land only on free cells that touch the rest', () => {
    const tiles = allPieces()[0]?.tiles ?? [];
    const bend = { shape: 'bend' as const, tiles };
    const s = { ...position(), phase: 'place' as const, piece: bend };
    const lay = (q: number, r: number, turn: number): (() => GameState) => () => applyAction(s, { type: 'place', q, r, turn });
    expect(lay(2, 0, 0)).not.toThrow();
    expect(lay(6, 0, 0)).toThrow();
    expect(lay(0, 0, 0)).toThrow();
    expect(lay(2, 0, 3)).toThrow();
    // Its far end may be what touches the camp.
    expect(lay(3, 1, 3)).not.toThrow();
    for (const shape of Object.keys(SHAPES) as Shape[]) {
      const all = placements(s.players[0]?.land ?? {}, shape);
      expect(new Set(all.map((a) => JSON.stringify(a))).size).toBe(all.length);
      for (const a of all) expect(() => applyAction({ ...s, piece: { shape, tiles: [...tiles, ...tiles] } }, a)).not.toThrow();
    }
  });

  it('pays a firefly for a den once, and only to its own kind', () => {
    const s = { ...position(), phase: 'settle' as const, animals: ['puma' as const] };
    const land = s.players[0]?.land as Land;
    land['1,0'] = { habitat: 'forest', homes: ['puma', 'toucan'], den: 'puma', animal: null };
    const after = applyAction(s, { type: 'settle', at: '1,0', animal: 'puma' });
    expect(after.players[0]?.fireflies).toBe(2);
    expect(after.players[0]?.land['1,0']).toEqual({ habitat: 'forest', homes: ['puma', 'toucan'], den: null, animal: 'puma' });
    const toucan = applyAction({ ...s, animals: ['toucan'] }, { type: 'settle', at: '1,0', animal: 'toucan' });
    expect(toucan.players[0]?.fireflies).toBe(1);
  });

  it('calls new animals for a firefly, as often as there are fireflies', () => {
    const s = position();
    (s.players[0] as Player).fireflies = 2;
    const once = applyAction(s, { type: 'renew', lots: [1, 3] });
    expect([once.phase, once.chooser, once.players[0]?.fireflies]).toEqual(['take', 0, 1]);
    expect([0, 2].map((i) => once.lots[i])).toEqual([0, 2].map((i) => s.lots[i]));
    expect(once.lots.map((l) => l.piece)).toEqual(s.lots.map((l) => l.piece));
    // What comes was in the bag, and what goes only returns to it afterwards.
    expect(once.lots[3]?.animals.concat(once.lots[1]?.animals ?? []).sort()).toEqual(s.bag.slice(-4).sort());
    checkInvariants(once);
    const twice = applyAction(once, { type: 'renew', lots: [0] });
    expect(() => applyAction(twice, { type: 'renew', lots: [0] })).toThrow();
    expect(() => applyAction(s, { type: 'renew', lots: [] })).toThrow();
  });

  it('exchanges a crowd for free, once per turn', () => {
    const s = position();
    const [a, b, c] = ANIMALS;
    s.bag.push(...s.lots.flatMap((l) => l.animals));
    s.lots.forEach((l, i) => (l.animals = i < 2 ? [a, a] : [b, c]));
    for (const x of s.lots.flatMap((l) => l.animals)) s.bag.splice(s.bag.indexOf(x), 1);
    checkInvariants(s);
    expect(crowds(s)).toEqual([a]);
    expect(() => applyAction(s, { type: 'disperse', animal: b })).toThrow();
    const after = applyAction(s, { type: 'disperse', animal: a });
    expect(after.players[0]?.fireflies).toBe(1);
    expect(after.lots.slice(2)).toEqual(s.lots.slice(2));
    checkInvariants(after);
    expect(getLegalActions(after).some((x) => x.type === 'disperse')).toBe(false);
  });

  it('moved one animal per turn for a firefly in the first edition only', () => {
    const s = { ...position(2, 3), phase: 'end' as const };
    const p = s.players[0];
    if (!p) throw new Error();
    p.fireflies = 2;
    p.land['1,0'] = { habitat: 'forest', homes: ['toucan'], den: null, animal: 'toucan' };
    const after = applyAction(s, { type: 'move', from: '1,0', to: '0,1' });
    expect(after.players[0]?.land['0,1']?.animal).toBe('toucan');
    expect(after.players[0]?.land['1,0']?.animal).toBeNull();
    expect(after.players[0]?.fireflies).toBe(1);
    expect(getLegalActions(after)).toEqual([{ type: 'endTurn' }]);
    expect(getLegalActions({ ...s, edition: 2 })).toEqual([{ type: 'endTurn' }]);
  });

  it('can be taken back until it ends or new animals come', () => {
    const fresh = newTable(configFor(1, 3));
    const start = play(fresh, { type: 'renew', lots: [0] }, null);
    expect([start.trail, rewind(start, 0)]).toEqual([{ states: [], sealed: true }, null]);
    const taken = play(start, { type: 'take', piece: 2, animal: 2 }, null);
    expect(taken.trail.states).toHaveLength(1);
    expect(rewind(taken, 0)).toEqual(start);
    let t = play(taken, first(taken.state), null);
    t = play(play(t, { type: 'release' }, null), { type: 'release' }, null);
    t = play(t, { type: 'endTurn' }, null);
    expect(t.trail.states).toHaveLength(0);
  });
});

describe('the trail', () => {
  const skipTurn = (s: GameState): GameState => {
    const taken = applyAction(s, { type: 'take', piece: 3, animal: 3 });
    const steps = [first(taken), { type: 'release' }, { type: 'release' }, { type: 'endTurn' }] as const;
    return steps.reduce<GameState>(applyAction, taken);
  };

  it('sends the front lot away after every turn alone', () => {
    const start = position(1);
    expect(skipTurn(start).lots[0]).toEqual(start.lots[1]);
    const company = position(2);
    expect(skipTurn(company).lots[0]).toEqual(company.lots[0]);
  });

  it('first brought a firefly to the front lot in the first edition', () => {
    const two = skipTurn(skipTurn(position(2, 3)));
    expect(two.lots.map((l) => l.fireflies)).toEqual([1, 0, 0, 0]);
    const start = position(1, 3);
    const once = skipTurn(start);
    expect(once.lots[0]).toEqual({ ...start.lots[0], fireflies: 1 });
    expect(skipTurn(once).lots[0]?.piece).toEqual(start.lots[1]?.piece);
  });

  it('never shows only one kind of animal', () => {
    const s = position();
    s.lots.forEach((l, i) => (l.animals = i === 3 ? ['condor', 'condor'] : ['puma', 'puma']));
    s.bag = [...s.bag.filter((a) => a !== 'puma'), 'puma', 'puma'];
    expect(new Set(skipTurn(s).lots.flatMap((l) => l.animals)).size).toBeGreaterThan(1);
  });
});

describe('a game', () => {
  it('starts with the same land for all and one goal per animal', () => {
    const s = createInitialState(configFor(4, 11), 11);
    expect(s.players.every((p) => Object.keys(p.land).length === 6 && ANIMALS.every((a) => homesFor(p.land, a).length === 1))).toBe(true);
    expect(Object.keys(s.goals)).toEqual([...ANIMALS]);
    expect(ROUNDS * 4 + 4).toBeLessThanOrEqual(allPieces().length);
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
