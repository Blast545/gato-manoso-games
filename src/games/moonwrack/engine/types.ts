import type { Common, Essence } from './data';

export interface PlayerConfig {
  name: string;
  controller: 'human' | 'bot';
}

export interface GameConfig {
  /** In seat order. */
  players: PlayerConfig[];
  seed: number;
}

export type Purse = Record<Essence, number>;

export interface Player {
  /** Null until chosen, and hidden from rivals until everyone has packed. */
  wrecker: string | null;
  /** The two wreckers to choose from; empty once chosen. */
  offers: string[];
  hand: string[];
  /** Face down, next card last. Its owner knows what is in it, not the order. */
  satchel: string[];
  /** Curios broken up for their essences, face up. */
  scrap: string[];
  /** Curios, landmarks and figureheads in front of the player, oldest first. */
  table: string[];
  lantern: string | null;
  purse: Purse;
  /** Done for this round. */
  retired: boolean;
}

/**
 * pack: each player in turn chooses a wrecker and three curios to start with.
 * lantern: each player in turn, last seat first, takes a first lantern.
 * play: turns of one action each, until everyone has retired.
 */
export type Phase = 'pack' | 'lantern' | 'play' | 'over';

export interface LogEntry {
  /** Null for what happens to everyone. */
  player: number | null;
  text: string;
  /** Why a bot did this. */
  reason?: string;
}

export interface GameState {
  config: GameConfig;
  rng: number;
  phase: Phase;
  round: number;
  /** Who begins this round. */
  lead: number;
  /** The first to retire this round, who begins the next. */
  nextLead: number | null;
  /** The player to move. */
  chooser: number;
  players: Player[];
  /** Landmarks still unclaimed, shallow to deep, also those under water. */
  shore: string[];
  /** Figureheads for sale. */
  figureheads: string[];
  figureheadDeck: string[];
  /** Lanterns nobody holds. */
  jetty: string[];
  /** Curios that are not in this game. */
  unused: string[];
  unusedWreckers: string[];
  /** Cards that were used this round. */
  tired: string[];
  /** Lamps lit on each card. */
  lamps: Record<string, number>;
  log: LogEntry[];
}

export type Action =
  | { type: 'pack'; wrecker: string; keep: string[] }
  | { type: 'lantern'; lantern: string }
  | { type: 'play'; card: string }
  | { type: 'scrap'; card: string; into: 'pearl' | 'parts' }
  /** Claim a landmark or a figurehead. */
  | { type: 'claim'; card: string }
  /** `pay` and `take` answer payOne and gainOne; `wake` names the card to wake. */
  | { type: 'use'; card: string; power: number; pay?: Common; take?: Common; wake?: string }
  | { type: 'retire'; lantern: string };
