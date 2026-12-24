// What players may know: everything but the order of the tiles and creatures
// still to come. The result is a playable position with both in a fixed other order.

import { cloneState } from './actions';
import { hashString, seedRng, shuffled } from './rng';
import type { GameState } from './types';

export function getVisibleState(state: GameState): GameState {
  const s = cloneState(state);
  s.config = { ...s.config, seed: 0 };
  s.log = [];
  const stack = [...s.stack].sort((a, b) => a.mouths - b.mouths || Number(a.oyster) - Number(b.oyster));
  const bag = [...s.bag].sort();
  const [tiles, r1] = shuffled(stack, seedRng(hashString(`${s.turn}|${JSON.stringify(stack)}|${bag.join()}`)));
  s.stack = tiles;
  [s.bag, s.rng] = shuffled(bag, r1);
  return s;
}
