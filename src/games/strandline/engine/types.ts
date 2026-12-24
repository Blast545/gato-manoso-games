// The state of a game and every move in it. Plain JSON all the way down, so a
// game can be saved, sent and compared.

import type { Creature, Tile } from './data';
import type { RngState } from './rng';
import type { Score, TideId } from './scoring';

export interface PlayerConfig {
  name: string;
  controller: 'human' | 'bot';
}

export interface GameConfig {
  players: PlayerConfig[];
  seed: number;
}

export interface Cell extends Tile {
  creature: Creature | null;
}

/** A player's tiles, by place ("column,row"). */
export type Shore = Record<string, Cell>;

export interface Player {
  shore: Shore;
  pearls: number;
}

/**
 * take: choose a tile and a creature from the strandline
 * place: lay the tile
 * settle: find the creature a home, or let it go
 * end: confirm the turn
 */
export type Phase = 'take' | 'place' | 'settle' | 'end' | 'over';

export interface GameState {
  config: GameConfig;
  rng: RngState;
  /** From 1. */
  round: number;
  rounds: number;
  /** Counts every turn of the game. */
  turn: number;
  phase: Phase;
  first: number;
  chooser: number;
  players: Player[];
  /** The three tide cards of this game. */
  tides: TideId[];
  /** The strandline. Tile i lies between creatures i and i + 1; the oldest are first. */
  tiles: Tile[];
  creatures: Creature[];
  /** What the player on turn has taken and not yet used. */
  tile: Tile | null;
  creature: Creature | null;
  /** Let go this turn; it returns to the bag when the turn ends. */
  released: Creature | null;
  /** Face-down tiles, the next one last. */
  stack: Tile[];
  bag: Creature[];
  scores: Score[] | null;
  log: LogEntry[];
}

export type Action =
  /** Costs a pearl for every tile that lies between the two. */
  | { type: 'take'; tile: number; creature: number }
  /** A wave: everything on the strandline is replaced. Costs a pearl. */
  | { type: 'wave' }
  /** Lay the tile after `turn` quarter turns, clockwise. */
  | { type: 'place'; at: string; turn: number }
  | { type: 'settle'; at: string }
  | { type: 'release' }
  | { type: 'endTurn' };

export interface LogEntry {
  /** null for the game itself. */
  player: number | null;
  text: string;
  reason?: string;
}
