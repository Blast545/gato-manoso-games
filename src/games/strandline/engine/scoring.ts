// What a shore is worth. The texts are what players read, and the examples are
// drawn in the game and tested: change text, example and rule together.

import { CREATURES, DOWN, LEFT, RIGHT, SIZE, UP } from './data';
import type { Creature } from './data';
import { PLACES, neighbors, poolsOf, spotOf } from './shore';
import type { Pool } from './shore';
import type { GameState, Shore } from './types';

export interface Goal {
  name: string;
  text: string;
  /** A small shore and what this goal gives for it. */
  example: { shore: Shore; points: number };
}

interface Look {
  shore: Shore;
  pools: Pool[];
}
type Rule = Goal & { score: (look: Look) => number };

const SIDES: Record<string, number> = { u: UP, r: RIGHT, d: DOWN, l: LEFT };

/** A shore written down: the mouths of each tile as letters, then its creature. */
export const shoreFrom = (cells: Record<string, string>): Shore =>
  Object.fromEntries(
    Object.entries(cells).map(([key, text]) => {
      const [mouths = '', creature] = text.split(' ');
      return [
        key,
        {
          mouths: [...mouths].reduce((sum, side) => sum + (SIDES[side] ?? 0), 0),
          oyster: false,
          creature: (creature as Creature | undefined) ?? null,
        },
      ];
    }),
  );

const example = (points: number, cells: Record<string, string>): Goal['example'] => ({
  shore: shoreFrom(cells),
  points,
});

/** The value for n, or the last one when n goes beyond the table. */
const step = (table: readonly number[], n: number): number => table[Math.min(n, table.length - 1)] ?? 0;
const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

const placesOf = (shore: Shore, creature: Creature): string[] =>
  Object.keys(shore).filter((k) => shore[k]?.creature === creature);
const livingIn = ({ places }: Pool, shore: Shore): Creature[] =>
  places.flatMap((k) => shore[k]?.creature ?? []);

const CRABS = [0, 1, 3, 6, 10, 15];
const ANEMONES = [0, 1, 3, 6, 10];
const STARFISH = [0, 1, 3, 6, 10, 15];

export const CREATURE_GOALS: Record<Creature, Rule> = {
  crab: {
    name: 'Crabs quarrel',
    text: 'Count your pools with exactly one crab: 1, 2, 3, 4 or 5 of them score 1, 3, 6, 10 or 15 points.',
    example: example(3, { '0,0': 'r crab', '1,0': 'l', '2,0': 'd crab', '2,1': 'u' }),
    score: ({ shore, pools }) =>
      step(CRABS, pools.filter((p) => livingIn(p, shore).filter((c) => c === 'crab').length === 1).length),
  },
  anemone: {
    name: 'Anemones gather',
    text: 'In each pool, 1, 2, 3 or 4 anemones score 1, 3, 6 or 10 points.',
    example: example(6, { '0,0': 'r anemone', '1,0': 'lrd anemone', '2,0': 'l anemone', '1,1': 'u' }),
    score: ({ shore, pools }) =>
      sum(pools.map((p) => step(ANEMONES, livingIn(p, shore).filter((c) => c === 'anemone').length))),
  },
  shrimp: {
    name: 'Shrimps clean',
    text: 'Each shrimp scores 1 point for every creature of another kind on its four sides, in any pool.',
    example: example(3, { '0,0': 'rd crab', '1,0': 'l shrimp', '2,0': 'd starfish', '1,1': 'l octopus' }),
    score: ({ shore }) =>
      sum(
        placesOf(shore, 'shrimp').map(
          (k) => neighbors(k).filter((n) => shore[n]?.creature && shore[n]?.creature !== 'shrimp').length,
        ),
      ),
  },
  octopus: {
    name: 'Octopuses hide',
    text: 'An octopus with no other octopus in its pool scores 2 points, and 1 more for each other kind of creature there.',
    example: example(4, { '0,0': 'rd crab', '1,0': 'l starfish', '0,1': 'u octopus' }),
    score: ({ shore, pools }) =>
      sum(
        pools.map((p) => {
          const all = livingIn(p, shore);
          return all.filter((c) => c === 'octopus').length === 1 ? 1 + new Set(all).size : 0;
        }),
      ),
  },
  starfish: {
    name: 'Starfish spread',
    text: 'Count the rows with a starfish: 1, 2, 3, 4 or 5 rows score 1, 3, 6, 10 or 15 points.',
    example: example(6, { '0,0': 'r starfish', '1,0': 'ld', '1,1': 'ud starfish', '1,2': 'u starfish' }),
    score: ({ shore }) => step(STARFISH, new Set(placesOf(shore, 'starfish').map((k) => spotOf(k).row)).size),
  },
};

export type TideId =
  | 'great'
  | 'still'
  | 'plunge'
  | 'breakwater'
  | 'stacks'
  | 'blowholes'
  | 'chorus'
  | 'mixed'
  | 'rush';

const lines = (shore: Shore, by: 'column' | 'row'): number[] =>
  Array.from({ length: SIZE }, (_, i) => Object.keys(shore).filter((k) => spotOf(k)[by] === i).length);

export const TIDES: Record<TideId, Rule> = {
  great: {
    name: 'Great Pool',
    text: '1 point for every tile of your largest pool.',
    example: example(4, { '0,0': 'rd', '1,0': 'l', '0,1': 'ur', '1,1': 'l', '2,1': 'd' }),
    score: ({ pools }) => Math.max(0, ...pools.map((p) => p.places.length)),
  },
  still: {
    name: 'Still Water',
    text: '2 points for every closed pool of two or more tiles.',
    example: example(4, { '0,0': 'r', '1,0': 'l', '0,1': 'r', '1,1': 'lr', '2,1': 'l' }),
    score: ({ pools }) => 2 * pools.filter((p) => p.open === 0 && p.places.length > 1).length,
  },
  plunge: {
    name: 'The Plunge',
    text: '2 points for every row that one pool of yours runs through. Your best pool counts.',
    example: example(6, { '1,0': 'ld', '1,1': 'ur', '2,1': 'ld', '2,2': 'u' }),
    score: ({ pools }) => 2 * Math.max(0, ...pools.map((p) => new Set(p.places.map((k) => spotOf(k).row)).size)),
  },
  breakwater: {
    name: 'Breakwater',
    text: '4 points for every row with a tile on all five places.',
    example: example(4, { '0,0': 'r', '1,0': 'lr', '2,0': 'l', '3,0': 'd', '4,0': 'l' }),
    score: ({ shore }) => 4 * lines(shore, 'row').filter((n) => n === SIZE).length,
  },
  stacks: {
    name: 'Sea Stacks',
    text: '4 points for every column with a tile on all five places.',
    example: example(4, { '0,0': 'd', '0,1': 'ud', '0,2': 'ur', '0,3': 'd', '0,4': 'u' }),
    score: ({ shore }) => 4 * lines(shore, 'column').filter((n) => n === SIZE).length,
  },
  blowholes: {
    name: 'Blowholes',
    text: '2 points for every empty place with a tile or the edge of the shore on all four sides.',
    example: example(2, { '2,1': 'l', '1,2': 'r', '3,2': 'd', '2,3': 'r' }),
    score: ({ shore }) => 2 * PLACES.filter((k) => !shore[k] && neighbors(k).every((n) => shore[n])).length,
  },
  chorus: {
    name: 'Full Chorus',
    text: '4 points for every set of all five kinds of creature, anywhere on your shore.',
    example: example(4, { '0,0': 'r crab', '1,0': 'l anemone', '2,0': 'd shrimp', '0,1': 'r octopus', '1,1': 'l starfish' }),
    score: ({ shore }) => 4 * Math.min(...CREATURES.map((c) => placesOf(shore, c).length)),
  },
  mixed: {
    name: 'Mixed Company',
    text: '4 points for every pool with three or more kinds of creature.',
    example: example(4, { '0,0': 'rd crab', '1,0': 'l shrimp', '0,1': 'ur', '1,1': 'l starfish' }),
    score: ({ shore, pools }) => 4 * pools.filter((p) => new Set(livingIn(p, shore)).size >= 3).length,
  },
  rush: {
    name: 'Rush Hour',
    text: '2 points for every creature in your fullest row.',
    example: example(6, { '0,0': 'r crab', '1,0': 'l anemone', '2,0': 'd crab', '1,1': 'u starfish' }),
    score: ({ shore }) => {
      const rows = Object.keys(shore).flatMap((k) => (shore[k]?.creature ? [spotOf(k).row] : []));
      return 2 * Math.max(...Array.from({ length: SIZE }, (_, i) => rows.filter((r) => r === i).length));
    },
  },
};

/** A game draws one card of each group: water, rock and life. */
export const TIDE_GROUPS: readonly (readonly TideId[])[] = [
  ['great', 'still', 'plunge'],
  ['breakwater', 'stacks', 'blowholes'],
  ['chorus', 'mixed', 'rush'],
];

export interface Score {
  creatures: Record<Creature, number>;
  /** In the order of the cards. */
  tides: number[];
  pearls: number;
  total: number;
}

export function scoreShore(shore: Shore, tides: readonly TideId[], pearls: number): Score {
  const look: Look = { shore, pools: poolsOf(shore) };
  const creatures = Object.fromEntries(
    CREATURES.map((c) => [c, CREATURE_GOALS[c].score(look)]),
  ) as Record<Creature, number>;
  const cards = tides.map((t) => TIDES[t].score(look));
  return {
    creatures,
    tides: cards,
    pearls,
    total: sum(Object.values(creatures)) + sum(cards) + pearls,
  };
}

export const standings = (s: GameState): Score[] =>
  s.players.map((p) => scoreShore(p.shore, s.tides, p.pearls));

/** The seats that win: the most points, and of these the most pearls. */
export function winners(scores: readonly Score[]): number[] {
  const rank = (s: Score): number => s.total * 1000 + s.pearls;
  const top = Math.max(...scores.map(rank));
  return scores.flatMap((s, i) => (rank(s) === top ? [i] : []));
}
