// A game in progress: the position and the log. Every move shows somebody
// something, so none can be taken back.

import type { Table as SharedTable } from 'gato-manoso-template/rules';
import type { TickingPost } from '../rules';
import { applyAction } from './actions';
import { createInitialState } from './setup';
import type { Action, GameConfig } from './types';

type Table = SharedTable<TickingPost>;

const NO_TRAIL = { states: [], sealed: false };

export function newTable(config: GameConfig): Table {
  const state = createInitialState(config, config.seed);
  return { state, log: state.log, trail: NO_TRAIL };
}

export function play(table: Table, action: Action): Table {
  const state = applyAction(table.state, action);
  return { state, log: state.log, trail: NO_TRAIL };
}
