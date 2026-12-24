// The position at the start of a game, and what the sea brings during it.

import { CREATURES, CREATURES_EACH, DOWN, LEFT, RIGHT, ROUNDS, START_PEARLS, TILES_OUT, UP, allTiles } from './data';
import type { Creature, Tile } from './data';
import { nextInt, seedRng, shuffled } from './rng';
import { TIDE_GROUPS } from './scoring';
import type { TideId } from './scoring';
import type { GameConfig, GameState, Shore } from './types';

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 4;

/** Everyone starts with a pool in the middle that runs to all sides. */
export const startingShore = (): Shore => ({
  '2,2': { mouths: UP | RIGHT | DOWN | LEFT, oyster: false, creature: null },
});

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
  const tides = TIDE_GROUPS.map((group) => group[draw(group.length)] as TideId);
  const [stack, r1] = shuffled(allTiles(), rng);
  const [bag, r2] = shuffled(
    CREATURES.flatMap((c) => Array.from({ length: CREATURES_EACH }, () => c)),
    r1,
  );
  const state: GameState = {
    config,
    rng: r2,
    round: 1,
    rounds: ROUNDS,
    turn: 1,
    phase: 'take',
    first,
    chooser: first,
    players: config.players.map(() => ({ shore: startingShore(), pearls: START_PEARLS })),
    tides,
    tiles: [],
    creatures: [],
    tile: null,
    creature: null,
    released: null,
    stack,
    bag,
    scores: null,
    log: [{ player: null, text: 'Round 1' }],
  };
  refill(state);
  return state;
}

/** Fill the strandline from its end. Changes `s`. */
export function refill(s: GameState): void {
  while (s.tiles.length < TILES_OUT) s.tiles.push(next(s.stack));
  while (s.creatures.length < TILES_OUT + 1) s.creatures.push(next(s.bag));
}

function next<T>(pile: T[]): T {
  const item = pile.pop();
  if (item === undefined) throw new Error('the sea has nothing left');
  return item;
}

/**
 * Wash these away and bring others. The tiles go under the stack; the creatures
 * return to the bag only after the new ones are drawn. Changes `s`.
 */
export function washAway(s: GameState, tiles: Tile[], creatures: Creature[]): void {
  s.stack.unshift(...tiles);
  refill(s);
  [s.bag, s.rng] = shuffled([...s.bag, ...creatures], s.rng);
}
