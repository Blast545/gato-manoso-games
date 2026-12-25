// What one player may know. Hands, the deck and the face-down cards are
// hidden; everything else in this game is open. The result is a playable
// position, with the unseen cards dealt out in an arbitrary but fixed way.

import { isWild } from './data';
import { cloneState } from './actions';
import { hashString, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { GameState } from './types';

/** `viewer` is -1 for someone who only watches. */
export function getVisibleState(state: GameState, viewer: number): GameState {
  if (state.phase === 'over') return state;
  const s = cloneState(state);
  s.config = { ...s.config, seed: 0 };
  const others = s.players.filter((_, i) => i !== viewer);
  // Everyone sees a wild card being taken and played.
  const unseen = [
    ...others.flatMap((p) => p.hand.filter((c) => !isWild(c))),
    ...s.deck,
    ...s.buried,
  ].sort();
  const [cards, rng] = shuffled(unseen, seedRng(hashString(`${s.turn}|${unseen.join()}`)));
  for (const p of others) {
    p.hand = p.hand.map((c) => (isWild(c) ? c : (cards.pop() ?? c)));
  }
  s.deck = s.deck.map((c) => cards.pop() ?? c);
  s.buried = s.buried.map((c) => cards.pop() ?? c);
  s.rng = rng;
  return s;
}
