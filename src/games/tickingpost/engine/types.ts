// The position of a game, and every move there is. Plain JSON throughout.

import type { ToolId } from './data';

export interface PlayerConfig {
  name: string;
  controller: 'human' | 'bot';
}

export interface GameConfig {
  players: PlayerConfig[];
  seed: number;
}

export interface Cog {
  /** Its number; 0 where the viewer may not see it. */
  n: number;
  stopped: boolean;
  /** Stamped with its number, for everyone to see. */
  inked: boolean;
  /** What notes left by wrong calls say: from `lo` to `hi`, and none of `not`. */
  lo: number;
  hi: number;
  not: number[];
}

export type Tie = 'same' | 'different';

/** One row of cogs. With two players, each looks after two. */
export interface Box {
  owner: number;
  /** As they lie on the table, left to right. */
  cogs: Cog[];
  /** Between each cog and the next. */
  ties: (Tie | null)[];
  /** Packed from high to low; null where the viewer may not know. */
  flipped: boolean | null;
  /** How many cogs of each number are inside, where a tuning fork told. */
  counted: (number | null)[];
}

export interface Weighing {
  box: number;
  at: number;
  box2: number;
  at2: number;
  result: 'lighter' | 'equal' | 'heavier';
}

export interface Seal {
  n: number;
  /** Opens once this many numbers are finished. */
  after: number;
}

export type Phase = 'choose' | 'tie' | 'turn' | 'over';

export interface LogEntry {
  player: number | null;
  text: string;
}

/** The last thing that happened to cogs, for the screen to point at. */
export interface Happening {
  kind: 'hit' | 'miss' | 'finish' | 'tie' | 'tool';
  player: number;
  cogs: { box: number; at: number }[];
}

export interface GameState {
  config: GameConfig;
  rng: number;
  phase: Phase;
  chooser: number;
  parcel: string | null;
  /** Copies of each number; index 0 is unused. */
  copies: number[];
  boxes: Box[];
  /** The tool each player brings, and whether it is spent. */
  crew: { tool: ToolId; used: boolean }[];
  shelf: ToolId[];
  /** Tools that arrive one by one as numbers are finished. */
  coming: ToolId[];
  clock: number;
  clockMax: number;
  /** Turns taken since the box was opened. */
  turns: number;
  /** [player][number]: at least this many cogs of it were dealt to them. */
  held: number[][];
  weighings: Weighing[];
  touchy: number[];
  seals: Seal[];
  finished: number[];
  oiled: boolean;
  misses: number;
  won: boolean;
  last: Happening | null;
  log: LogEntry[];
}

export type ToolAction =
  | { type: 'coffee'; from: ToolSource }
  | { type: 'oil'; from: ToolSource }
  | { type: 'stamp'; from: ToolSource; box: number; at: number }
  | { type: 'twine'; from: ToolSource; box: number }
  | { type: 'fork'; from: ToolSource; box: number; n: number }
  | { type: 'scale'; from: ToolSource; box: number; at: number; box2: number; at2: number };

/** The player's own tool, or one from the shelf. */
export type ToolSource = 'own' | 'shelf';

export type Action =
  | { type: 'open'; parcel: string }
  | { type: 'tie'; box: number; at: number }
  | { type: 'call'; box: number; at: number; n: number }
  | { type: 'finish'; n: number }
  | { type: 'wait' }
  | ToolAction;
