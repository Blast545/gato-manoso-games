// What players may know: everything but the order of the land stack and the
// bag. The result is a playable position with both in a fixed other order.

import { cloneState } from './actions';
import { hashString, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { GameState } from './types';

export function getVisibleState(state: GameState): GameState {
  const s = cloneState(state);
  s.config = { ...s.config, seed: 0 };
  s.log = [];
  const stack = s.stack.map((p) => JSON.stringify(p)).sort();
  const bag = [...s.bag].sort();
  const [pieces, r1] = shuffled(stack, seedRng(hashString(`${s.turn}|${stack.join()}|${bag.join()}`)));
  s.stack = pieces.map((p) => JSON.parse(p) as GameState['stack'][number]);
  [s.bag, s.rng] = shuffled(bag, r1);
  return s;
}
