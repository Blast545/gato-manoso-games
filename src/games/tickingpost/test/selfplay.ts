// Plays whole games without a person: with random moves or with the bots.

import { chooseAction } from '../bots/heuristic';
import { applyAction, getLegalActions } from '../engine/actions';
import { nextInt, seedRng } from 'gato-manoso-template/rng';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';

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
    const type = pick([...new Set(actions.map((a) => a.type))]);
    return pick(actions.filter((a) => a.type === type));
  };
}

export const botChooser: Chooser = (state) => chooseAction(getVisibleState(state, state.chooser));

/** `minutes` replaces the parcel's own clock. */
export function playGame(
  players: number,
  parcel: string,
  seed: number,
  choose: Chooser,
  check: (state: GameState) => void = () => {},
  minutes?: number,
): { state: GameState; actions: Action[] } {
  let state = applyAction(createInitialState(configFor(players, seed), seed), { type: 'open', parcel });
  if (minutes !== undefined) state = { ...state, clock: minutes, clockMax: minutes };
  const actions: Action[] = [{ type: 'open', parcel }];
  while (state.phase !== 'over') {
    if (actions.length > 1000) throw new Error('the game does not end');
    check(state);
    const action = choose(state);
    state = applyAction(state, action);
    actions.push(action);
  }
  check(state);
  return { state, actions };
}
