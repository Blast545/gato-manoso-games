import type { BotSpeed, GameTypes, Trail } from './rules';

/** What a game's screen needs, whether the game runs here or on the server. */
export interface TableStore<G extends GameTypes> {
  state: G['State'] | null;
  uiLog: G['Entry'][];
  /** The seat played on this device; -1 when only watching. */
  humanSeat: number;
  dispatch: (action: G['Action']) => void;
  /** The human's moves that can still be taken back. */
  trail: Trail<G['Step']>;
  /** Return to a position on the trail. */
  goBack: (index: number) => void;
  speed: BotSpeed;
  setSpeed: (speed: BotSpeed) => void;
}
