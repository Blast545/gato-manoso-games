// The position at the start of a game.

import { ANIMALS, ANIMALS_EACH, COMPANY, HABITATS, LOTS, ROUNDS, allPieces, residents } from './data';
import type { Animal, Habitat } from './data';
import { keyOf, neighbor } from './hex';
import { OLD_EDITIONS } from './legacy';
import type { Edition } from './legacy';
import { nextInt, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { Goals } from './scoring';
import type { GameConfig, GameState, Land, Lot } from './types';

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 4;

const EDITION: Edition = { rounds: ROUNDS, company: COMPANY, pieces: allPieces };

/** Everyone starts around a campfire with one hex of each habitat, and one home for each animal. */
const CAMP: readonly Habitat[] = ['forest', 'grassland', 'lagoon', 'canyon', 'peaks'];

export function startingLand(old = false): Land {
  const center = { q: 0, r: 0 };
  const land: Land = { [keyOf(center)]: { habitat: null, homes: [], den: null, animal: null } };
  CAMP.forEach((habitat, i) => {
    const both = residents(habitat);
    const homes = old ? both : [ANIMALS[HABITATS.indexOf(habitat)] ?? 'puma'];
    land[keyOf(neighbor(center, i))] = { habitat, homes, den: null, animal: null };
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
  const { pieces = 'triangles' } = config;
  const edition = pieces === 'triangles' ? EDITION : OLD_EDITIONS[pieces];
  const old = pieces === 2;
  const first = draw(n);
  const goals = Object.fromEntries(ANIMALS.map((a) => [a, draw(3)])) as Goals;
  const [stack, r1] = shuffled(edition.pieces(), rng);
  const [bag, r2] = shuffled(
    ANIMALS.flatMap((a) => Array.from({ length: ANIMALS_EACH }, () => a)),
    r1,
  );
  const state: GameState = {
    config,
    edition: pieces === 'triangles' ? 2 : 1,
    rng: r2,
    round: 1,
    rounds: edition.rounds,
    turn: 1,
    phase: 'take',
    first,
    chooser: first,
    moved: false,
    players: config.players.map(() => ({ land: startingLand(old), fireflies: 1 })),
    goals,
    lots: [],
    piece: null,
    animals: [],
    released: [],
    stack,
    bag,
    scores: null,
    log: [{ player: null, text: 'Round 1' }],
  };
  refill(state, edition.company);
  return state;
}

/** Fill the trail from the back, and renew the animals if all are the same. Changes `s`. */
export function refill(s: GameState, company = s.lots[0]?.animals.length ?? COMPANY): void {
  while (s.lots.length < LOTS) {
    const piece = s.stack.pop();
    const animals = draw(s, company);
    if (!piece) throw new Error('the trail ran dry');
    s.lots.push({ piece, animals, fireflies: 0 } satisfies Lot);
  }
  while (new Set(s.lots.flatMap((l) => l.animals)).size === 1) {
    s.bag.push(...s.lots.flatMap((l) => l.animals));
    shuffleBag(s);
    for (const lot of s.lots) lot.animals = draw(s, company);
  }
}

/** New animals in place of some on the trail, which return to the bag afterwards. Changes `s`. */
export function replaceAnimals(s: GameState, leaves: (animal: Animal, lot: number) => boolean): void {
  const gone: Animal[] = [];
  s.lots = s.lots.map((lot, i) => ({
    ...lot,
    animals: lot.animals.map((animal) => {
      if (!leaves(animal, i)) return animal;
      gone.push(animal);
      return draw(s, 1)[0] ?? animal;
    }),
  }));
  s.bag.push(...gone);
  shuffleBag(s);
  refill(s);
}

/** Take animals out of the bag. Changes `s`. */
function draw(s: GameState, count: number): Animal[] {
  if (s.bag.length < count) throw new Error('the bag ran dry');
  return s.bag.splice(-count).reverse();
}

export function shuffleBag(s: GameState): void {
  [s.bag, s.rng] = shuffled<Animal>(s.bag, s.rng);
}

