import type { Bundle, Common, Essence } from './data';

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
  /** What is left of the packet this player drafts from. */
  packet: string[];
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
 * draft: each player in turn keeps one curio of a packet, then packets move on.
 * pack: each player in turn chooses a wrecker; the satchel is shuffled.
 * lantern: each player in turn, last seat first, takes a first lantern.
 * play: turns of one action each, until everyone has retired.
 */
export type Phase = 'draft' | 'pack' | 'lantern' | 'play' | 'over';

export interface LogEntry {
  /** Null for what happens to everyone. */
  player: number | null;
  text: string;
  /** Why a bot did this. */
  reason?: string;
}

/** A storm that has not reached everyone yet. */
export interface Storm {
  from: number;
  strength: number;
  /** Who it still reaches; the first of them is to answer. */
  waiting: number[];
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
  /** Essences waiting on cards for the next round. */
  stowed: Record<string, Bundle>;
  storm: Storm | null;
  log: LogEntry[];
}

export type Action =
  | { type: 'pick'; card: string }
  | { type: 'pack'; wrecker: string }
  | { type: 'lantern'; lantern: string }
  | { type: 'play'; card: string }
  | { type: 'scrap'; card: string; into: 'pearl' | [Common, Common] }
  /** Claim a landmark or a figurehead. */
  | { type: 'claim'; card: string }
  /** `pay` and `take` answer payOne and gainOne; `wake` names the card to wake. */
  | { type: 'use'; card: string; power: number; pay?: Common; take?: Common; wake?: string }
  | { type: 'retire'; lantern: string }
  // The three answers to a storm: take it, tire a shelter, or give up a curio.
  | { type: 'brace' }
  | { type: 'shelter'; card: string }
  | { type: 'overboard'; card: string };
