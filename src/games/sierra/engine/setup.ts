// The position at the start of a game.

import { ANIMALS, ANIMALS_EACH, LOTS, allPieces } from './data';
import type { Animal, Habitat } from './data';
import { keyOf, neighbor } from './hex';
import { nextInt, seedRng, shuffled } from './rng';
import type { Goals } from './scoring';
import type { GameConfig, GameState, Land, Lot } from './types';

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 4;

/** Everyone starts around a campfire with one hex of each habitat. */
const CAMP: readonly Habitat[] = ['forest', 'grassland', 'lagoon', 'canyon', 'peaks'];

export function startingLand(): Land {
  const center = { q: 0, r: 0 };
  const land: Land = { [keyOf(center)]: { habitat: null, den: null, animal: null } };
  CAMP.forEach((habitat, i) => {
    land[keyOf(neighbor(center, i))] = { habitat, den: null, animal: null };
  });
  return land;
}

export function createInitialState(config: GameConfig, seed: number): GameState {
  const n = config.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`cannot play with ${n} players`);
  let rng = seedRng(seed);
  const draw = (sides: number): number => {
    const [value, next] = nextInt(rng, sides);
    rng = next;
    return value;
  };
  const first = draw(n);
  const goals = Object.fromEntries(ANIMALS.map((a) => [a, draw(3)])) as Goals;
  const [stack, r1] = shuffled(allPieces(), rng);
  const [bag, r2] = shuffled(
    ANIMALS.flatMap((a) => Array.from({ length: ANIMALS_EACH }, () => a)),
    r1,
  );
  const state: GameState = {
    config,
    rng: r2,
    round: 1,
    turn: 1,
    phase: 'take',
    first,
    chooser: first,
    moved: false,
    players: config.players.map(() => ({ land: startingLand(), fireflies: 1 })),
    goals,
    lots: [],
    piece: null,
    animal: null,
    released: null,
    stack,
    bag,
    scores: null,
    log: [{ player: null, text: 'Round 1' }],
  };
  refill(state);
  return state;
}

/** Fill the trail from the back, and renew the animals if all four are the same. Changes `s`. */
export function refill(s: GameState): void {
  while (s.lots.length < LOTS) {
    const piece = s.stack.pop();
    const animal = s.bag.pop();
    if (!piece || !animal) throw new Error('the trail ran dry');
    s.lots.push({ piece, animal, fireflies: 0 } satisfies Lot);
  }
  while (s.lots.every((l) => l.animal === s.lots[0]?.animal)) {
    s.bag.push(...s.lots.map((l) => l.animal));
    shuffleBag(s);
    for (const lot of s.lots) lot.animal = s.bag.pop() ?? lot.animal;
  }
}

export function shuffleBag(s: GameState): void {
  [s.bag, s.rng] = shuffled<Animal>(s.bag, s.rng);
}

