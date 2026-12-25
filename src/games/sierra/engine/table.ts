// A game in progress as the app keeps it: the position, the log, and the moves
// that can still be taken back: all of the current turn since new animals last
// came onto the trail.

import type { Table as SharedTable } from 'gato-manoso-template/rules';
import type { Sierra } from '../rules';
import { applyAction } from './actions';
import { createInitialState } from './setup';
import type { Action, GameConfig, GameState } from './types';

export type Table = SharedTable<Sierra>;

const NOTHING = { states: [] as GameState[], sealed: false };

export function newTable(config: GameConfig): Table {
  const state = createInitialState(config, config.seed);
  return { state, log: [...state.log], trail: NOTHING };
}

export function play(table: Table, action: Action, reason: string | null): Table {
  const before = table.state;
  const state = applyAction(before, action);
  const added = state.log
    .slice(before.log.length)
    .map((entry, i) => (reason && i === 0 ? { ...entry, reason } : entry));
  let trail: Table['trail'] = { ...table.trail, states: [...table.trail.states, before] };
  if (action.type === 'renew' || action.type === 'disperse') trail = { states: [], sealed: true };
  if (state.turn !== before.turn) trail = NOTHING;
  return { state, log: [...table.log, ...added], trail };
}

/** Return to a position on the trail; null when there is no such position. */
export function rewind(table: Table, index: number): Table | null {
  const state = table.trail.states[index];
  if (!state) return null;
  return {
    state,
    log: table.log.slice(0, state.log.length),
    trail: { ...table.trail, states: table.trail.states.slice(0, index) },
  };
}
