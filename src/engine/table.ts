// A game in progress as the app keeps it: the position, the log with the bots'
// reasons, and the moves that can still be taken back. Shared by the solo game
// and the online server, so both play and rewind in exactly the same way.

import { applyAction } from './actions';
import { createInitialState } from './setup';
import type { Action, GameConfig, GameState, LogEntry } from './types';
import { EMPTY_TRAIL, extendTrail } from './undo';
import type { Trail } from './undo';

export interface Table {
  state: GameState;
  log: LogEntry[];
  trail: Trail;
}

export function newTable(config: GameConfig): Table {
  const state = createInitialState(config, config.seed);
  return { state, log: [...state.log], trail: EMPTY_TRAIL };
}

export function play(table: Table, action: Action, reason: string | null): Table {
  const before = table.state;
  const state = applyAction(before, action);
  const added = state.log
    .slice(before.log.length)
    .map((entry, i) => (reason && i === 0 ? { ...entry, reason } : entry));
  return {
    state,
    log: [...table.log, ...added],
    trail: extendTrail(table.trail, before, action, state),
  };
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
