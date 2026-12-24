// What one player may know. Hidden cogs lose their number altogether, so a
// device never holds anything its player should not see.

import { cloneState, isOpen } from './actions';
import { parcelOf } from './data';
import type { GameState } from './types';

/** `viewer` is -1 for someone who only watches. */
export function getVisibleState(state: GameState, viewer: number): GameState {
  const s = cloneState(state);
  s.config = { ...s.config, seed: 0 };
  s.rng = 0;
  // Once it is over, the boxes are opened.
  if (s.phase === 'over') return s;
  // The kinds of tools still to come are a surprise; how many is not.
  s.coming = s.coming.map(() => 'coffee');
  const mayFlip = parcelOf(s.parcel)?.flips === true;
  for (const box of s.boxes) {
    if (box.owner === viewer) continue;
    if (mayFlip) box.flipped = null;
    for (const cog of box.cogs) if (!isOpen(cog)) cog.n = 0;
  }
  return s;
}
