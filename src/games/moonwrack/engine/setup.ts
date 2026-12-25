import {
  CURIOS, ESSENCES, FIGUREHEADS, FIGUREHEADS_SHOWN, LANDMARKS, LANTERNS, PACKET_SIZE, SHORE,
  SPARE_LANTERNS, START, WRECKERS,
} from './data';
import type { Card } from './data';
import { nextInt, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { GameConfig, GameState, Player, Purse } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

const ids = (cards: readonly Card[]): string[] => cards.map((c) => c.id);

export function createInitialState(config: GameConfig, seed: number): GameState {
  const n = config.players.length;
  const depths = SHORE[n];
  if (!depths) throw new Error(`Moonwrack is for ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  let rng = seedRng(seed);
  const shuffle = (cards: readonly Card[]): string[] => {
    const [out, next] = shuffled(ids(cards), rng);
    rng = next;
    return out;
  };
  const curios = shuffle(CURIOS);
  const wreckers = shuffle(WRECKERS);
  const figureheads = shuffle(FIGUREHEADS);
  const lanterns = shuffle(LANTERNS);
  const shore = depths.flatMap((count, i) =>
    shuffle(LANDMARKS.filter((c) => c.depth === i + 1)).slice(0, count),
  );
  const [lead, after] = nextInt(rng, n);

  const players = config.players.map(
    (): Player => ({
      wrecker: null,
      offers: wreckers.splice(0, 2),
      packet: curios.splice(0, PACKET_SIZE),
      hand: [],
      satchel: [],
      scrap: [],
      table: [],
      lantern: null,
      purse: Object.fromEntries(ESSENCES.map((e) => [e, START[e] ?? 0])) as Purse,
      retired: false,
    }),
  );
  return {
    config,
    rng: after,
    phase: 'draft',
    round: 0,
    lead,
    nextLead: null,
    chooser: lead,
    players,
    shore,
    figureheads: figureheads.splice(0, FIGUREHEADS_SHOWN),
    figureheadDeck: figureheads,
    jetty: lanterns.slice(0, n + SPARE_LANTERNS),
    unused: curios,
    unusedWreckers: wreckers,
    tired: [],
    lamps: {},
    stowed: {},
    storm: null,
    log: [{ player: null, text: 'The sea draws back' }],
  };
}
