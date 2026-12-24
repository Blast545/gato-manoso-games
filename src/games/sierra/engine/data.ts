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
  diamond: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 2, r: -1 }],
  wave: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }, { q: 2, r: 1 }],
  arch: [{ q: 0, r: 0 }, { q: 1, r: -1 }, { q: 2, r: -1 }, { q: 2, r: 0 }],
  star: [{ q: 1, r: 0 }, { q: 0, r: 0 }, { q: -1, r: 1 }, { q: 0, r: -1 }].map(({ q, r }) => ({ q: q - 1, r })),
  /** Only in games that began when land came in twos. */
  pair: [{ q: 0, r: 0 }, { q: 1, r: 0 }],
} as const satisfies Record<string, readonly Hex[]>;
export type Shape = keyof typeof SHAPES;

export interface Piece {
  shape: Shape;
  tiles: readonly Tile[];
}

export const ROUNDS = 9;
export const LOTS = 4;
/** Animals that come with every piece of land. */
export const COMPANY = 2;
export const ANIMALS_EACH = 20;

/** Which habitats a piece joins, by their place in HABITATS counted from `a`. */
const BLENDS: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 1, 1],
  [0, 0, 2, 2],
  [1, 0, 0, 3],
];

/**
 * 60 pieces: every shape in fifteen blends of habitats, so that all habitats
 * are equally common. Each piece has one tile without animals, one with both
 * residents of its habitat and two with one of them, which take turns. Every
 * other piece has a den on one of these two.
 */
export function allPieces(): Piece[] {
  const pieces: Piece[] = [];
  const next = Object.fromEntries(HABITATS.map((h) => [h, 0])) as Record<Habitat, number>;
  const dens = Object.fromEntries(ANIMALS.map((a) => [a, 0])) as Record<Animal, number>;
  for (const shape of ['diamond', 'wave', 'arch', 'star'] as const) {
    BLENDS.forEach((blend, b) => {
      HABITATS.forEach((_, a) => {
        const n = pieces.length;
        const plain = (n + b) % 4;
        const shared = (plain + 1 + (a % 3)) % 4;
        const tiles = blend.map((step, i): Tile => {
          const habitat = HABITATS[(a + step) % HABITATS.length] ?? 'forest';
          if (i === plain) return { habitat, homes: [], den: null };
          const both = residents(habitat);
          if (i === shared) return { habitat, homes: both, den: null };
          const animal = both[next[habitat]++ % 2] ?? 'puma';
          return { habitat, homes: [animal], den: null };
        });
        if (n % 2 === 0) {
          // The den goes to the animal that has the fewest so far.
          const [tile] = tiles
            .filter((t) => t.homes.length === 1)
            .sort((x, y) => dens[x.homes[0] ?? 'puma'] - dens[y.homes[0] ?? 'puma']);
          const animal = tile?.homes[0];
          if (tile && animal) {
            tile.den = animal;
            dens[animal] += 1;
          }
        }
        pieces.push({ shape, tiles });
      });
    });
  }
  return pieces;
}
