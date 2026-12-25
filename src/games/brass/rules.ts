// Brass as the shared solo store and online rooms run it.

import type { GameRules } from 'gato-manoso-template/rules';
import { BOT_NAMES } from './bots/names';
import { botDecision, botDelay } from './bots/turn';
import { getLegalActions } from './engine/actions';
import { MAX_PLAYERS, MIN_PLAYERS } from './engine/setup';
import { newTable, play, rewind } from './engine/table';
import type { Action, GameState, LogEntry } from './engine/types';
import { getVisibleState } from './engine/visibility';

export interface Brass {
  State: GameState;
  Action: Action;
  Entry: LogEntry;
  /** Undo only needs to know how many moves there are. */
  Step: null;
}

export const rules: GameRules<Brass> = {
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  botNames: BOT_NAMES,
  newTable,
  play,
  rewind,
  toMove: (state) => (state.phase === 'over' ? null : state.chooser),
  legalActions: getLegalActions,
  view: (state, seat) => {
    // The seed would give away every card. The log is sent apart.
    const seedless = { ...state, config: { ...state.config, seed: 0 }, log: [] };
    return state.phase === 'over' ? { ...seedless, rng: 0 } : getVisibleState(seedless, seat);
  },
  step: () => null,
  decide: botDecision,
  botDelay,
};
