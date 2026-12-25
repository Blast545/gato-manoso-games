// When and how a bot acts at a real table, solo or online.

import type { BotSpeed } from 'gato-manoso-template/rules';
import { getLegalActions } from '../engine/actions';
import type { GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from './heuristic';
import type { BotDecision } from './heuristic';

export function botDelay(speed: BotSpeed, state: GameState): number {
  if (state.phase === 'draft') return 60;
  if (speed === 'fast') return 120;
  return state.phase === 'play' ? 1100 : 400;
}

/** The current player's move, decided from what that player may see. */
export function botDecision(state: GameState): BotDecision | null {
  try {
    return chooseAction(getVisibleState(state, state.chooser));
  } catch {
    // Absolute fallback: the bot must never stall the game.
    const action = getLegalActions(state)[0];
    return action ? { action, reason: '' } : null;
  }
}
