// Games that began before every piece was a triangle. They keep their own
// pieces and the rules of the first edition: a firefly joins the land that has
// waited longest and can pay for moving an animal, and the smallest area
// counts twice. `GameState.edition` tells the rules apart.
// Three: pieces of three hexagons in three shapes, two animals with each, ten rounds.
// Four: pieces of four hexagons, two animals with each, nine rounds.
// Two: pieces of two hexagons, one animal with each, sixteen rounds, and every
// animal at home anywhere in its habitats. Positions stored back then also
// need a translation.

import { ANIMALS, HABITATS, addDen, residents, threes } from './data';
import type { Animal, Habitat, Piece, Tile } from './data';
import type { GameState } from './types';

const OLD_ROUNDS = 16;

/** What a new game needs to know about its pieces. */
export interface Edition {
  rounds: number;
  /** Animals that come with every piece of land. */
  company: number;
  pieces: () => Piece[];
}

export const OLD_EDITIONS: Record<2 | 3 | 4, Edition> = {
  2: { rounds: OLD_ROUNDS, company: 1, pieces: oldPieces },
  3: { rounds: 10, company: 2, pieces: () => threes(['row', 'bend', 'clover']) },
  4: { rounds: 9, company: 2, pieces: fourPieces },
};

interface OldHalf {
  habitat: Habitat;
  den: Animal | null;
}

const oldPiece = (halves: readonly OldHalf[]): Piece => ({
  shape: 'pair',
  tiles: halves.map((h): Tile => ({ ...h, homes: residents(h.habitat) })),
});

/** The 80 pieces, in the order that saved games were shuffled from. */
function oldPieces(): Piece[] {
  const pieces: Piece[] = [];
  const half = (habitat: Habitat, den: Animal | null = null): OldHalf => ({ habitat, den });
  const add = (...halves: OldHalf[]): void => void pieces.push(oldPiece(halves));
  HABITATS.forEach((a, i) => {
    for (const den of [null, null, ...residents(a)]) add(half(a, den), half(a));
    HABITATS.slice(i + 1).forEach((b, apart) => {
      for (let plain = 0; plain < 4; plain++) add(half(a), half(b));
      add(half(a, residents(a)[apart % 2]), half(b));
      add(half(a), half(b, residents(b)[(apart + 1) % 2]));
    });
  });
  return pieces;
}

/** Which habitats a piece of four joins, by their place in HABITATS counted from `a`. */
const FOUR_BLENDS: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 1, 1],
  [0, 0, 2, 2],
  [1, 0, 0, 3],
];

/**
 * The 60 pieces of four, in the order that saved games were shuffled from. Each
 * piece has one tile without animals, one with both residents of its habitat
 * and two with one of them, which take turns. Every other piece has a den on
 * one of these two.
 */
function fourPieces(): Piece[] {
  const pieces: Piece[] = [];
  const next = Object.fromEntries(HABITATS.map((h) => [h, 0])) as Record<Habitat, number>;
  const dens = Object.fromEntries(ANIMALS.map((a) => [a, 0])) as Record<Animal, number>;
  for (const shape of ['diamond', 'wave', 'arch', 'star'] as const) {
    FOUR_BLENDS.forEach((blend, b) => {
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
        if (n % 2 === 0) addDen(tiles, dens);
        pieces.push({ shape, tiles });
      });
    });
  }
  return pieces;
}

interface OldCell extends Omit<OldHalf, 'habitat'> {
  habitat: Habitat | null;
  animal: Animal | null;
}

interface OldState extends Omit<GameState, 'edition' | 'rounds' | 'players' | 'lots' | 'piece' | 'animals' | 'released' | 'stack'> {
  players: { land: Record<string, OldCell>; fireflies: number }[];
  lots: { piece: OldHalf[]; animal: Animal; fireflies: number }[];
  piece: OldHalf[] | null;
  animal: Animal | null;
  released: Animal | null;
  stack: OldHalf[][];
}

/** A position as it is stored today, whenever it was stored. */
export function upToDate(stored: GameState | Omit<GameState, 'edition'> | OldState): GameState {
  if ('edition' in stored) return stored;
  if ('rounds' in stored) return { ...stored, edition: 1 };
  const { animal, ...rest } = stored;
  return {
    ...rest,
    edition: 1,
    rounds: OLD_ROUNDS,
    players: stored.players.map((p) => ({
      ...p,
      land: Object.fromEntries(
        Object.entries(p.land).map(([k, c]) => [k, { ...c, homes: c.habitat ? residents(c.habitat) : [] }]),
      ),
    })),
    lots: stored.lots.map((l) => ({ piece: oldPiece(l.piece), animals: [l.animal], fireflies: l.fireflies })),
    piece: stored.piece && oldPiece(stored.piece),
    animals: animal ? [animal] : [],
    released: stored.released ? [stored.released] : [],
    stack: stored.stack.map(oldPiece),
  };
}
