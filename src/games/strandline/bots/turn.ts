// When and how a bot acts at a real table, solo or online.

import type { BotMove, BotSpeed } from '../../../shared/rules';
import { getLegalActions } from '../engine/actions';
import type { GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import type { Strandline } from '../rules';
import { chooseAction } from './heuristic';

export function botDelay(speed: BotSpeed, state: GameState): number {
  if (speed === 'fast') return 60;
  return state.phase === 'take' ? 700 : state.phase === 'end' ? 300 : 500;
}

/** The current chooser's move, decided from what that player may see. */
export function botDecision(state: GameState): BotMove<Strandline> | null {
  try {
    return { action: chooseAction(getVisibleState(state)), reason: '' };
  } catch {
    // Absolute fallback: the bot must never stall the game.
    const action = getLegalActions(state)[0];
    return action ? { action, reason: '' } : null;
  }
}
