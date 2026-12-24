// The state of a game and every move in it. Plain JSON all the way down, so a
// game can be saved, sent and compared.

import type { Animal, Habitat, Piece } from './data';
import type { Goals, Score } from './scoring';
import type { RngState } from './rng';

export interface PlayerConfig {
  name: string;
  controller: 'human' | 'bot';
}

export interface GameConfig {
  players: PlayerConfig[];
  seed: number;
}

export interface Cell {
  /** null: the campfire everyone starts around, home to no animal. */
  habitat: Habitat | null;
  /** The kind of animal that brings a firefly when it settles here first. */
  den: Animal | null;
  animal: Animal | null;
}

/** A player's land, by cell key ("q,r"). */
export type Land = Record<string, Cell>;

export interface Player {
  land: Land;
  fireflies: number;
}

/** A land piece and the animal waiting beside it on the trail. */
export interface Lot {
  piece: Piece;
  animal: Animal;
  fireflies: number;
}

/**
 * take: choose land and an animal from the trail
 * place: lay the land
 * settle: find the animal a home, or let it go
 * end: confirm the turn, or first move an animal
 */
export type Phase = 'take' | 'place' | 'settle' | 'end' | 'over';

export interface GameState {
  config: GameConfig;
  rng: RngState;
  /** From 1. */
  round: number;
  /** Counts every turn of the game. */
  turn: number;
  phase: Phase;
  first: number;
  chooser: number;
  /** An animal was already moved this turn. */
  moved: boolean;
  players: Player[];
  /** The scoring goal in play for each animal. */
  goals: Goals;
  /** The trail; the pair that has waited longest is first. */
  lots: Lot[];
  /** What the player on turn has taken and not yet used. */
  piece: Piece | null;
  animal: Animal | null;
  /** An animal let go this turn; it returns to the bag when the turn ends. */
  released: Animal | null;
  /** Face-down pieces, the next one last. */
  stack: Piece[];
  bag: Animal[];
  scores: Score[] | null;
  log: LogEntry[];
}

export type Action =
  /** Different lots cost a firefly. */
  | { type: 'take'; piece: number; animal: number }
  /** Lay the first half at q,r and the second beside it, `turn` sixths clockwise from the right. */
  | { type: 'place'; q: number; r: number; turn: number }
  | { type: 'settle'; at: string }
  | { type: 'release' }
  /** Costs a firefly. */
  | { type: 'move'; from: string; to: string }
  | { type: 'endTurn' };

export interface LogEntry {
  /** null for the game itself. */
  player: number | null;
  text: string;
  reason?: string;
}
