// Plays whole games without a person: with random moves or with the bots.

import { applyAction, getLegalActions } from '../engine/actions';
import { nextInt, seedRng } from 'gato-manoso-template/rng';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from '../bots/heuristic';
import { checkInvariants } from './invariants';

export const configFor = (players: number, seed: number): GameConfig => ({
  seed,
  players: Array.from({ length: players }, (_, i) => ({ name: `P${i + 1}`, controller: 'bot' })),
});

export type Chooser = (state: GameState) => Action;

export function randomChooser(seed: number): Chooser {
  let rng = seedRng(seed ^ 0x5bd1e995);
  const pick = <T>(items: readonly T[]): T => {
    const [i, next] = nextInt(rng, items.length);
    rng = next;
    return items[i] as T;
  };
  return (state) => {
    const actions = getLegalActions(state);
    // Pick the kind of move first, so that rare kinds get their turn.
    const types = [...new Set(actions.map((a) => a.type))];
    const rare = types.filter((t) => t !== 'pass' && t !== 'loan' && t !== 'scout');
    const type = rare.length > 0 && pick([0, 1, 2, 3]) > 0 ? pick(rare) : pick(types);
    return pick(actions.filter((a) => a.type === type));
  };
}

export const botChooser: Chooser = (state) =>
  chooseAction(getVisibleState(state, state.chooser), state.chooser).action;

export function playGame(
  players: number,
  seed: number,
  choose: Chooser,
): { state: GameState; actions: Action[] } {
  let state = createInitialState(configFor(players, seed), seed);
  const actions: Action[] = [];
  checkInvariants(state);
  while (state.phase !== 'over') {
    if (actions.length > 5000) throw new Error('the game does not end');
    const action = choose(state);
    actions.push(action);
    state = applyAction(state, action);
    checkInvariants(state);
  }
  return { state, actions };
}
