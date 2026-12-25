// The state of a game, and every move that can be made in it. Plain JSON all
// the way down, so a game can be saved, sent and compared.

import type { CardId, Cube, Demand, Era, Industry, MerchantTown } from './data';
import type { Place } from './map';
import type { RngState } from 'gato-manoso-template/rng';

export interface PlayerConfig {
  name: string;
  controller: 'human' | 'bot';
}

export interface GameConfig {
  players: PlayerConfig[];
  seed: number;
}

export interface Tile {
  owner: number;
  industry: Industry;
  level: number;
  /** Turned over: it has paid its income and will score. */
  flipped: boolean;
  /** Coal, iron or beer still on it. */
  stock: number;
}

export interface Player {
  money: number;
  /** Money spent this round; decides the next turn order. */
  spent: number;
  /** Position on the income track, 0-99. */
  income: number;
  vp: number;
  hand: CardId[];
  /** Tiles left on the player's own board: the level of each, lowest first. */
  mat: Record<Industry, number[]>;
  links: number;
}

export interface Merchant {
  town: MerchantTown;
  demand: Demand;
  beer: boolean;
}

/**
 * Something that must be settled before the action goes on. Steps with only one
 * possible outcome are settled by the engine; the rest wait for a `take`.
 */
export type Step =
  /** Take a cube for something at these places (a town, or the ends of a link). */
  | { kind: Cube; at: Place[] }
  | { kind: 'beer'; at: Place[]; merchant: number | null }
  /** A new mine or works ships its cubes to the market. */
  | { kind: 'ship'; space: string }
  | { kind: 'flip'; space: string }
  /** Gloucester's gift: remove a tile without paying iron. */
  | { kind: 'gift' };

/**
 * action: choose an action and the card that pays for it
 * settle: choose where a cube, a barrel or a gift comes from
 * more: go on with the same action (second rail link, next sale, second tile)
 * endTurn: confirm the turn
 * shortfall: sell a tile to cover negative income
 */
export type Phase = 'action' | 'settle' | 'more' | 'endTurn' | 'shortfall' | 'over';

export type FollowUp = 'network' | 'sell' | 'develop';

export interface PointsLine {
  links: number;
  tiles: number;
}

export interface GameState {
  config: GameConfig;
  rng: RngState;
  era: Era;
  /** Round within the era, from 1. */
  round: number;
  /** Counts every turn of the game. */
  turn: number;
  phase: Phase;
  /** Whoever has to decide now. */
  chooser: number;
  order: number[];
  /** Position in `order` of the player whose turn it is. */
  orderIndex: number;
  actionsLeft: number;
  steps: Step[];
  followUp: FollowUp | null;
  players: Player[];
  /** Players whose income of this round is still to be settled, next first. */
  incomeQueue: number[];
  deck: CardId[];
  discard: CardId[];
  /** One face-down card per player, out of play until the rail era. */
  buried: CardId[];
  /** By space id. */
  tiles: Record<string, Tile>;
  /** Owner by route id. */
  links: Record<string, number>;
  merchants: Merchant[];
  market: Record<Cube, number>;
  /** Points scored at the end of each era, per player. */
  scores: Partial<Record<Era, PointsLine[]>>;
  log: LogEntry[];
}

export type Action =
  | { type: 'build'; card: CardId; space: string; industry: Industry }
  | { type: 'network'; card: CardId; route: string }
  | { type: 'develop'; card: CardId; industry: Industry }
  | { type: 'sell'; card: CardId; space: string; merchant: number }
  | { type: 'loan'; card: CardId }
  | { type: 'scout'; card: CardId; card2: CardId; card3: CardId }
  | { type: 'pass'; card: CardId }
  /** Go on with the action just taken. */
  | { type: 'moreNetwork'; route: string }
  | { type: 'moreDevelop'; industry: Industry }
  | { type: 'moreSell'; space: string; merchant: number }
  | { type: 'enough' }
  /** Settle a step: from a tile's space, from the merchant sold to, or a gift. */
  | { type: 'take'; from: string }
  | { type: 'gift'; industry: Industry | null }
  | { type: 'liquidate'; space: string }
  | { type: 'endTurn' };

export interface LogEntry {
  /** null for the game itself. */
  player: number | null;
  text: string;
  reason?: string;
}
