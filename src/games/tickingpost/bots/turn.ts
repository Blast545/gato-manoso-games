// When and how a bot acts at a real table, solo or online.

import type { BotSpeed } from 'gato-manoso-template/rules';
import { getLegalActions } from '../engine/actions';
import type { Action, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from './heuristic';

/** Pause before a bot acts, long enough to read what the last one did. */
export function botDelay(speed: BotSpeed, state: GameState): number {
  const slow = state.phase === 'turn' ? 1900 : 900;
  return speed === 'fast' ? slow / 4 : slow;
}

export function botDecision(state: GameState): { action: Action; reason: string } | null {
  try {
    return { action: chooseAction(getVisibleState(state, state.chooser)), reason: '' };
  } catch {
    // Absolute fallback: the bot must never stall the game.
    const action = getLegalActions(state)[0];
    return action ? { action, reason: '' } : null;
  }
}
