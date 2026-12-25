// A game in progress as the app keeps it: the position and the log with the
// bots' reasons. A turn is one action and the next player follows at once, so
// nothing can be taken back; the screen asks before it acts instead.

import type { Table as SharedTable } from 'gato-manoso-template/rules';
import type { Moonwrack } from '../rules';
import { applyAction } from './actions';
import { createInitialState } from './setup';
import type { Action, GameConfig } from './types';

type Table = SharedTable<Moonwrack>;

const NO_TRAIL: Table['trail'] = { states: [], sealed: false };

export function newTable(config: GameConfig): Table {
  const state = createInitialState(config, config.seed);
  return { state, log: [...state.log], trail: NO_TRAIL };
}

export function play(table: Table, action: Action, reason: string | null): Table {
  const state = applyAction(table.state, action);
  const added = state.log
    .slice(table.state.log.length)
    .map((entry, i) => (reason && i === 0 ? { ...entry, reason } : entry));
  return { state, log: [...table.log, ...added], trail: NO_TRAIL };
}
