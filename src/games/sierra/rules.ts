// Sierra Mansa as the shared solo store and online rooms run it.

import type { GameRules } from 'gato-manoso-template/rules';
import { BOT_NAMES } from './bots/names';
import { botDecision, botDelay } from './bots/turn';
import { getLegalActions } from './engine/actions';
import { upToDate } from './engine/legacy';
import { MAX_PLAYERS } from './engine/setup';
import { newTable, play, rewind } from './engine/table';
import type { Action, GameState, LogEntry } from './engine/types';
import { getVisibleState } from './engine/visibility';

export interface Sierra {
  State: GameState;
  Action: Action;
  Entry: LogEntry;
  /** Undo only needs to know how many moves there are. */
  Step: null;
}

export const rules: GameRules<Sierra> = {
  // The rules also work for one, but an online room needs company.
  minSeats: 2,
  maxSeats: MAX_PLAYERS,
  botNames: BOT_NAMES,
  newTable,
  // Online rooms may hold a position from when land came in twos.
  play: (table, action, reason) => play({ ...table, state: upToDate(table.state) }, action, reason),
  rewind,
  toMove: (state) => (state.phase === 'over' ? null : state.chooser),
  legalActions: (state) => getLegalActions(upToDate(state)),
  view: (state) => getVisibleState(upToDate(state)),
  step: () => null,
  decide: (state) => botDecision(upToDate(state)),
  botDelay,
};
