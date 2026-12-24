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
  /** Hexagons per piece. Solo games name it since there are three editions; 3 when missing. */
  pieces?: 2 | 3 | 4;
}

export interface Cell {
  /** null: the campfire everyone starts around, home to no animal. */
  habitat: Habitat | null;
  /** The animals printed here: the only ones that can live here. */
  homes: readonly Animal[];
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

/** A land piece and the animals waiting beside it on the trail. */
export interface Lot {
  piece: Piece;
  animals: Animal[];
  fireflies: number;
}

/**
 * take: choose land and animals from the trail
 * place: lay the land
 * settle: find each animal a home, or let it go
 * end: confirm the turn, or first move an animal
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
  /** An animal was already moved this turn. */
  moved: boolean;
  players: Player[];
  /** The scoring goal in play for each animal. */
  goals: Goals;
  /** The trail; the lot that has waited longest is first. */
  lots: Lot[];
  /** What the player on turn has taken and not yet used. */
  piece: Piece | null;
  animals: Animal[];
  /** Animals let go this turn; they return to the bag when the turn ends. */
  released: Animal[];
  /** Face-down pieces, the next one last. */
  stack: Piece[];
  bag: Animal[];
  scores: Score[] | null;
  log: LogEntry[];
}

export type Action =
  /** Land of one lot and the animals of another; different ones cost a firefly. */
  | { type: 'take'; piece: number; animal: number }
  /** Lay the piece with its first hexagon at q,r, turned clockwise by `turn` sixths. */
  | { type: 'place'; q: number; r: number; turn: number }
  /** The first animal in hand when none is named, as in older games. */
  | { type: 'settle'; at: string; animal?: Animal }
  | { type: 'release'; animal?: Animal }
  /** Costs a firefly. */
  | { type: 'move'; from: string; to: string }
  | { type: 'endTurn' };

export interface LogEntry {
  /** null for the game itself. */
  player: number | null;
  text: string;
  reason?: string;
}
