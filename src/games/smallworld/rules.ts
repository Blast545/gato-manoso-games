// Small World Underground as the shared solo store and online rooms run it.

import type { GameRules } from 'gato-manoso-template/rules';
import { BOT_NAMES } from './bots/names';
import { botDecision, botDelay } from './bots/turn';
import { getLegalActions } from './engine/actions';
import { newTable, play, rewind } from './engine/table';
import type { Action, GameState, LogEntry, Phase } from './engine/types';
import { getVisibleState } from './engine/visibility';

export interface SmallWorld {
  State: GameState;
  Action: Action;
  Entry: LogEntry;
  Step: { phase: Phase };
}

export const rules: GameRules<SmallWorld> = {
  minSeats: 2,
  maxSeats: 5,
  botNames: BOT_NAMES,
  newTable,
  play,
  rewind,
  toMove: (state) => (state.gameOver ? null : state.chooser),
  legalActions: getLegalActions,
  view: (state, seat) => {
    // The seed would give away every card and die roll. The log is sent apart.
    const seedless = { ...state, config: { ...state.config, seed: 0 }, log: [] };
    return state.gameOver ? { ...seedless, rng: 0 } : getVisibleState(seedless, seat);
  },
  step: ({ phase }) => ({ phase }),
  decide: botDecision,
  botDelay: (speed, state) => botDelay(speed, state.phase),
};
