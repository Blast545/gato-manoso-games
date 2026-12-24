// Everything printed on the pieces of Sierra Mansa: habitats, animals and land.

import type { Hex } from './hex';

export const HABITATS = ['peaks', 'forest', 'grassland', 'lagoon', 'canyon'] as const;
export type Habitat = (typeof HABITATS)[number];

export const ANIMALS = ['condor', 'puma', 'toucan', 'capybara', 'flamingo'] as const;
export type Animal = (typeof ANIMALS)[number];

/** Each animal lives in two habitats, and each habitat is home to two animals. */
export const HOMES: Record<Animal, readonly [Habitat, Habitat]> = {
  condor: ['canyon', 'peaks'],
  puma: ['peaks', 'forest'],
  toucan: ['forest', 'grassland'],
  capybara: ['grassland', 'lagoon'],
  flamingo: ['lagoon', 'canyon'],
};

export const residents = (habitat: Habitat): Animal[] =>
  ANIMALS.filter((a) => HOMES[a].includes(habitat));

/** One hexagon of a land piece. */
export interface Tile {
  habitat: Habitat;
  /** The animals printed on it: the only ones that can live here. */
  homes: readonly Animal[];
  /** The first animal of this kind to settle here brings a firefly. */
  den: Animal | null;
}

/**
 * The hexagons of each shape, in the order in which `Piece.tiles` fills them.
 * The first is at 0,0, and the piece turns around it.
 */
export const SHAPES = {
  clover: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 1 }],
  // Only in games that began before every piece was a triangle.
  row: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }],
  bend: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }],
  diamond: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 2, r: -1 }],
  wave: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }, { q: 2, r: 1 }],
  arch: [{ q: 0, r: 0 }, { q: 1, r: -1 }, { q: 2, r: -1 }, { q: 2, r: 0 }],
  star: [{ q: 1, r: 0 }, { q: 0, r: 0 }, { q: -1, r: 1 }, { q: 0, r: -1 }].map(({ q, r }) => ({ q: q - 1, r })),
  pair: [{ q: 0, r: 0 }, { q: 1, r: 0 }],
} as const satisfies Record<string, readonly Hex[]>;
export type Shape = keyof typeof SHAPES;

export interface Piece {
  shape: Shape;
  tiles: readonly Tile[];
}

export const ROUNDS = 10;
export const LOTS = 4;
/** Animals that come with every piece of land. */
export const COMPANY = 2;
export const ANIMALS_EACH = 20;
/** This many of one kind on the trail are a crowd, which may be sent back for free. */
export const CROWD = 4;

/** Which habitats a piece joins, by their place in HABITATS counted from `a`. */
const BLENDS: readonly (readonly [number, number, number])[] = [
  [0, 0, 1],
  [2, 0, 0],
  [1, 0, 2],
  [0, 3, 1],
];

/** The 60 pieces of a game, all of them triangles. */
export const allPieces = (): Piece[] => threes(['clover', 'clover', 'clover']);

/**
 * 60 pieces of three: twenty blends of habitats in each of these shapes, so
 * that all habitats are equally common. Every tile has an animal: one shows both residents of
 * its habitat and the others one of them, taking turns. Every other piece has
 * a den on one of these two.
 */
export function threes(shapes: readonly [Shape, Shape, Shape]): Piece[] {
  const pieces: Piece[] = [];
  const next = Object.fromEntries(HABITATS.map((h) => [h, 0])) as Record<Habitat, number>;
  const dens = Object.fromEntries(ANIMALS.map((a) => [a, 0])) as Record<Animal, number>;
  shapes.forEach((shape, i) => {
    BLENDS.forEach((blend, b) => {
      const shared = (i + b) % 3;
      HABITATS.forEach((_, a) => {
        const n = pieces.length;
        const tiles = blend.map((step, t): Tile => {
          const habitat = HABITATS[(a + step) % HABITATS.length] ?? 'forest';
          const both = residents(habitat);
          const animal = both[t === shared ? 0 : next[habitat]++ % 2] ?? 'puma';
          return { habitat, homes: t === shared ? both : [animal], den: null };
        });
        if (n % 2 === 0) addDen(tiles, dens);
        pieces.push({ shape, tiles });
      });
    });
  });
  return pieces;
}

/** Put a den beside a single picture, of the animal that has the fewest so far. */
export function addDen(tiles: readonly Tile[], dens: Record<Animal, number>): void {
  const [tile] = tiles
    .filter((t) => t.homes.length === 1)
    .sort((x, y) => dens[x.homes[0] ?? 'puma'] - dens[y.homes[0] ?? 'puma']);
  const animal = tile?.homes[0];
  if (!tile || !animal) return;
  tile.den = animal;
  dens[animal] += 1;
}
