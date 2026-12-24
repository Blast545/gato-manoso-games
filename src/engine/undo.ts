// Taking back moves. The app keeps the positions a player has passed through
// since their turn began (or since fate last stepped in), and going back means
// returning to one of them and cutting the action log to match.

import type { Action, GameState, Phase } from './types';

export interface Trail {
  /** The position before each move that can still be taken back, oldest first. */
  states: GameState[];
  /** Earlier moves of this turn are final: a die or a discovery followed them (A65). */
  sealed: boolean;
}

/** As much of a trail as the back buttons need. */
export interface TrailPhases {
  states: readonly { phase: Phase }[];
  sealed: boolean;
}

export const EMPTY_TRAIL: Trail = { states: [], sealed: false };

/** Did this move show the player a die roll or a face-down Place/Relic? */
function revealsFate(before: GameState, action: Action, after: GameState): boolean {
  return (
    action.type === 'finalConquest' ||
    action.type === 'wispConquer' ||
    after.markerDeck.length !== before.markerDeck.length
  );
}

/** The trail after `action` turned `before` into `after`. */
export function extendTrail(
  trail: Trail,
  before: GameState,
  action: Action,
  after: GameState,
): Trail {
  // Once someone else has the move, nothing before that can be taken back.
  if (
    after.gameOver ||
    after.chooser !== before.chooser ||
    after.activePlayer !== before.activePlayer
  ) {
    return EMPTY_TRAIL;
  }
  if (revealsFate(before, action, after)) return { states: [], sealed: true };
  return { states: [...trail.states, before], sealed: trail.sealed };
}

/** Where "back to the previous phase" leads, as an index into the trail. */
export function previousPhase(
  trail: TrailPhases,
  current: { phase: Phase },
): { index: number; phase: Phase } | null {
  for (let index = trail.states.length - 1; index >= 0; index--) {
    const phase = trail.states[index]?.phase;
    if (phase !== undefined && phase !== current.phase) return { index, phase };
  }
  return null;
}
