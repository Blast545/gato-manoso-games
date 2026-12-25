// Moonwrack as the shared solo store and online rooms run it.

import type { GameRules } from 'gato-manoso-template/rules';
import { BOT_NAMES } from './bots/names';
import { botDecision, botDelay } from './bots/turn';
import { getLegalActions } from './engine/actions';
import { MAX_PLAYERS, MIN_PLAYERS } from './engine/setup';
import { newTable, play } from './engine/table';
import type { Action, GameState, LogEntry } from './engine/types';
import { getVisibleState } from './engine/visibility';

export interface Moonwrack {
  State: GameState;
  Action: Action;
  Entry: LogEntry;
  /** No move can be taken back. */
  Step: null;
}

export const rules: GameRules<Moonwrack> = {
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  botNames: BOT_NAMES,
  newTable,
  play,
  rewind: () => null,
  toMove: (state) => (state.phase === 'over' ? null : state.chooser),
  legalActions: getLegalActions,
  // The log is sent apart.
  view: (state, seat) => ({ ...getVisibleState(state, seat), log: [] }),
  step: () => null,
  decide: botDecision,
  botDelay,
};
