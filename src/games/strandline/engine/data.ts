// The pieces of Strandline. An original game: keep its names, numbers and wording our own.

/** A shore is a square of places, `SIZE` wide and as many rows deep. */
export const SIZE = 5;
export const ROUNDS = 16;
/** Tiles on the strandline. The creatures lie in the gaps and at both ends, so there is one more. */
export const TILES_OUT = 4;
export const START_PEARLS = 1;

export type Zone = 'spray' | 'shallows' | 'deep';

/** The zone of each row, from the top. */
export const ROW_ZONES: readonly Zone[] = ['spray', 'shallows', 'shallows', 'deep', 'deep'];

export type Creature = 'crab' | 'anemone' | 'shrimp' | 'octopus' | 'starfish';
export const CREATURES: readonly Creature[] = ['crab', 'anemone', 'shrimp', 'octopus', 'starfish'];
export const CREATURES_EACH = 18;

/** The zones where a creature can live. */
export const HOMES: Record<Creature, readonly Zone[]> = {
  crab: ['spray', 'shallows'],
  anemone: ['spray', 'shallows'],
  shrimp: ['shallows', 'deep'],
  octopus: ['deep'],
  starfish: ['spray', 'shallows', 'deep'],
};

/** The four sides of a tile, clockwise from the top, as bits of `mouths`. */
export const [UP, RIGHT, DOWN, LEFT] = [1, 2, 4, 8] as const;

/** Rock with one pool in it. */
export interface Tile {
  /** The sides where the pool runs on. */
  mouths: number;
  /** Gives a pearl when its pool closes. */
  oyster: boolean;
}

/** Every kind of tile: its mouths, how many there are, and how many of these have an oyster. */
const KINDS: readonly [mouths: number, count: number, oysters: number][] = [
  [UP, 12, 4],
  [UP | DOWN, 16, 5],
  [UP | RIGHT, 24, 8],
  [UP | RIGHT | DOWN, 22, 7],
  [UP | RIGHT | DOWN | LEFT, 10, 4],
];

export const allTiles = (): Tile[] =>
  KINDS.flatMap(([mouths, count, oysters]) =>
    Array.from({ length: count }, (_, i) => ({ mouths, oyster: i < oysters })),
  );

/** The mouths after `turn` quarter turns, clockwise. */
export const turnedMouths = (mouths: number, turn: number): number =>
  ((mouths << turn) | (mouths >> (4 - turn))) & 15;
