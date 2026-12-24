// Strandline as the shared solo store and online rooms run it.

import type { GameRules } from '../../shared/rules';
import { BOT_NAMES } from './bots/names';
import { botDecision, botDelay } from './bots/turn';
import { getLegalActions } from './engine/actions';
import { MAX_PLAYERS } from './engine/setup';
import { newTable, play, rewind } from './engine/table';
import type { Action, GameState, LogEntry } from './engine/types';
import { getVisibleState } from './engine/visibility';

export interface Strandline {
  State: GameState;
  Action: Action;
  Entry: LogEntry;
  /** Undo only needs to know how many moves there are. */
  Step: null;
}

export const rules: GameRules<Strandline> = {
  // The rules also work for one, but an online room needs company.
  minSeats: 2,
  maxSeats: MAX_PLAYERS,
  botNames: BOT_NAMES,
  newTable,
  play,
  rewind,
  toMove: (state) => (state.phase === 'over' ? null : state.chooser),
  legalActions: getLegalActions,
  view: getVisibleState,
  step: () => null,
  decide: botDecision,
  botDelay,
};
