// Taking back moves. The app keeps the positions a player has passed through
// since their turn began, and going back means returning to one of them and
// cutting the action log to match. Nothing random happens before a turn ends,
// so every move of the current turn can be taken back.

import type { GameState } from './types';

export interface Trail {
  /** The position before each move that can still be taken back, oldest first. */
  states: GameState[];
  /** Never here: nothing random interrupts a turn. */
  sealed: boolean;
}

export const EMPTY_TRAIL: Trail = { states: [], sealed: false };

/** The trail after a move turned `before` into `after`. */
export function extendTrail(trail: Trail, before: GameState, after: GameState): Trail {
  // Cards are drawn when a turn ends, so nothing before that can be taken back.
  if (after.phase === 'over' || after.turn !== before.turn) return EMPTY_TRAIL;
  return { states: [...trail.states, before], sealed: false };
}
