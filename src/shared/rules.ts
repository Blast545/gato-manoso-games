// What a game must offer so that the solo store, the online rooms and the bots
// can run it without knowing which game it is.

/** The types of one game, bundled so that they travel as one parameter. */
export interface GameTypes {
  /** A position. Plain JSON, because it is stored and sent. */
  State: unknown;
  /** A move: one flat object, also plain JSON. */
  Action: unknown;
  /** A line of the game log. */
  Entry: unknown;
  /** What the back buttons need to know about an earlier position. */
  Step: unknown;
}

export interface TableConfig {
  /** In seat order. */
  players: { name: string; controller: 'human' | 'bot' }[];
  seed: number;
}

export interface Trail<Position> {
  /** The position before each move that can still be taken back, oldest first. */
  states: readonly Position[];
  /** Earlier moves of this turn are final. */
  sealed: boolean;
}

/** A game in progress. */
export interface Table<G extends GameTypes> {
  state: G['State'];
  log: G['Entry'][];
  trail: Trail<G['State']>;
}

export type BotSpeed = 'normal' | 'fast';

export interface BotMove<G extends GameTypes> {
  action: G['Action'];
  /** Shown in the log. */
  reason: string;
}

/** Everything here is pure: the same input always gives the same answer. */
export interface GameRules<G extends GameTypes> {
  minSeats: number;
  maxSeats: number;
  /** At least `maxSeats - 1` of them. */
  botNames: readonly string[];
  newTable(config: TableConfig): Table<G>;
  play(table: Table<G>, action: G['Action'], reason: string | null): Table<G>;
  /** Return to a position on the trail; null when there is no such position. */
  rewind(table: Table<G>, index: number): Table<G> | null;
  /** The seat that must act now, or null when the game is over. */
  toMove(state: G['State']): number | null;
  legalActions(state: G['State']): G['Action'][];
  /** What this seat may see (-1: a spectator). Must never contain the seed. */
  view(state: G['State'], seat: number): G['State'];
  step(state: G['State']): G['Step'];
  /** The move of a bot in the seat to move. Must not throw. */
  decide(state: G['State']): BotMove<G> | null;
  /** Milliseconds a bot waits before this move, so people can follow. */
  botDelay(speed: BotSpeed, state: G['State']): number;
}
