// Games that began before land came in fours: pieces of two hexagons, one
// animal with each, sixteen rounds, and every animal at home anywhere in its
// habitats. The rules are the same, so such games only need their own pieces
// and a translation of positions stored back then.

import { HABITATS, residents } from './data';
import type { Animal, Habitat, Piece, Tile } from './data';
import type { GameState } from './types';

export const OLD_ROUNDS = 16;

interface OldHalf {
  habitat: Habitat;
  den: Animal | null;
}

const oldPiece = (halves: readonly OldHalf[]): Piece => ({
  shape: 'pair',
  tiles: halves.map((h): Tile => ({ ...h, homes: residents(h.habitat) })),
});

/** The 80 pieces, in the order that saved games were shuffled from. */
export function oldPieces(): Piece[] {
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

interface OldCell extends Omit<OldHalf, 'habitat'> {
  habitat: Habitat | null;
  animal: Animal | null;
}

interface OldState extends Omit<GameState, 'rounds' | 'players' | 'lots' | 'piece' | 'animals' | 'released' | 'stack'> {
  players: { land: Record<string, OldCell>; fireflies: number }[];
  lots: { piece: OldHalf[]; animal: Animal; fireflies: number }[];
  piece: OldHalf[] | null;
  animal: Animal | null;
  released: Animal | null;
  stack: OldHalf[][];
}

/** A position as it is stored today, whenever it was stored. */
export function upToDate(stored: GameState | OldState): GameState {
  if ('rounds' in stored) return stored;
  const { animal, ...rest } = stored;
  return {
    ...rest,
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
