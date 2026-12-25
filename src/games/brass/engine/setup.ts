// The position at the start of a game.

import {
  DECK,
  HAND_SIZE,
  INCOME_START,
  INDUSTRIES,
  LINKS_EACH,
  MARKETS,
  MERCHANT_TILES,
  MERCHANT_TOWNS,
  START_MONEY,
  TILES,
} from './data';
import type { CardId, Industry, MerchantTown } from './data';
import { seedRng, shuffled } from 'gato-manoso-template/rng';
import type { GameConfig, GameState, Player } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

function newMat(): Record<Industry, number[]> {
  const levels = (industry: Industry): number[] =>
    TILES[industry].flatMap((spec, i) => Array.from({ length: spec.count }, () => i + 1));
  return Object.fromEntries(INDUSTRIES.map((i) => [i, levels(i)])) as Record<Industry, number[]>;
}

export function fullDeck(players: number): CardId[] {
  return Object.entries(DECK).flatMap(([card, counts]) =>
    Array.from({ length: counts[players - 2] ?? 0 }, () => card as CardId),
  );
}

export function createInitialState(config: GameConfig, seed: number): GameState {
  const n = config.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`cannot play with ${n} players`);
  const [order, r1] = shuffled(
    config.players.map((_, i) => i),
    seedRng(seed),
  );
  const [demands, r2] = shuffled(
    MERCHANT_TILES.filter((t) => t.from <= n).map((t) => t.demand),
    r1,
  );
  const [deck, rng] = shuffled(fullDeck(n), r2);

  const spaces = (Object.keys(MERCHANT_TOWNS) as MerchantTown[]).flatMap((town) => {
    const { spaces: count, from } = MERCHANT_TOWNS[town];
    return from <= n ? Array.from({ length: count }, () => town) : [];
  });
  const players = config.players.map(
    (): Player => ({
      money: START_MONEY,
      spent: 0,
      income: INCOME_START,
      vp: 0,
      hand: deck.splice(0, HAND_SIZE),
      mat: newMat(),
      links: LINKS_EACH,
    }),
  );
  const buried = deck.splice(0, n);

  return {
    config,
    rng,
    era: 'canal',
    round: 1,
    turn: 1,
    phase: 'action',
    chooser: order[0] ?? 0,
    order,
    orderIndex: 0,
    // Everyone takes a single action in the very first round.
    actionsLeft: 1,
    steps: [],
    followUp: null,
    players,
    incomeQueue: [],
    deck,
    discard: [],
    buried,
    tiles: {},
    links: {},
    merchants: spaces.map((town, i) => {
      const demand = demands[i] ?? 'none';
      return { town, demand, beer: demand !== 'none' };
    }),
    market: { coal: MARKETS.coal.start, iron: MARKETS.iron.start },
    scores: {},
    log: [{ player: null, text: 'The Canal Era begins' }],
  };
}
