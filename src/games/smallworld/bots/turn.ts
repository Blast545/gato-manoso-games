// When and how a bot acts at a real table, solo or online.

import type { BotSpeed } from 'gato-manoso-template/rules';
import { getLegalActions } from '../engine/actions';
import type { GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from './heuristic';
import type { BotDecision } from './heuristic';

/** Pause before a bot acts: long enough on conquests to follow the attack. */
export function botDelay(speed: BotSpeed, phase: GameState['phase']): number {
  if (speed === 'fast') return 120;
  if (phase === 'conquest') return 850;
  if (phase === 'pickCombo' || phase === 'startTurn') return 600;
  return 220;
}

/** The current chooser's move, decided from what that player may see. */
export function botDecision(state: GameState): BotDecision | null {
  try {
    return chooseAction(getVisibleState(state, state.chooser), state.chooser);
  } catch {
    // Absolute fallback: the bot must never stall the game.
    const action = getLegalActions(state)[0];
    return action ? { action, reason: 'fallback' } : null;
  }
}
