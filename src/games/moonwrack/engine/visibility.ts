// What one player may know. Hands, satchels and the figurehead deck are
// hidden, and so is who the others come as until everyone has packed. The
// result is a playable position, with unseen cards in an arbitrary fixed order.

import { cloneState } from './actions';
import { isPacking } from './queries';
import { hashString, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { GameState } from './types';

/** `viewer` is -1 for someone who only watches. */
export function getVisibleState(state: GameState, viewer: number): GameState {
  const s = cloneState(state);
  s.config = { ...s.config, seed: 0 };
  if (state.phase === 'over') return { ...s, rng: 0 };

  // Seeded from what everyone knows, because the number is sent along.
  let rng = seedRng(hashString(`${s.round}|${s.log.length}|${viewer}`));
  const hide = (cards: string[]): string[] => {
    // Sorted first: the true order must not show through the shuffle.
    const [out, next] = shuffled([...cards].sort(), rng);
    rng = next;
    return out;
  };

  const others = s.players.filter((_, i) => i !== viewer);
  // Until the game begins, rivals' cards could be anything not in sight.
  const pool = hide([...others.flatMap((p) => [...p.packet, ...p.hand, ...p.satchel]), ...s.unused]);
  const deal = (n: number): string[] => pool.splice(0, n);
  for (const p of others) {
    p.packet = deal(p.packet.length);
    p.hand = deal(p.hand.length);
    p.satchel = deal(p.satchel.length);
  }
  s.unused = deal(s.unused.length);
  // Its owner knows what a satchel holds, but not in which order.
  const me = s.players[viewer];
  if (me) me.satchel = hide(me.satchel);

  if (isPacking(s)) {
    const wreckers = hide([
      ...others.flatMap((p) => [...p.offers, ...(p.wrecker ? [p.wrecker] : [])]),
      ...s.unusedWreckers,
    ]);
    for (const p of others) {
      if (p.wrecker !== null) p.wrecker = null;
      else p.offers = wreckers.splice(0, 2);
    }
    s.unusedWreckers = wreckers;
  }
  // The order would tell which wreckers the others turned down.
  s.unusedWreckers.sort();
  s.figureheadDeck = hide(s.figureheadDeck);
  s.rng = rng;
  return s;
}
