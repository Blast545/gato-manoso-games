import { parcelOf, copiesOf } from '../engine/data';
import { applyAction } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import type { Action, Cog, GameState } from '../engine/types';
import { configFor } from './selfplay';

export function opened(parcel: string, players: number, seed = 1): GameState {
  return applyAction(createInitialState(configFor(players, seed), seed), { type: 'open', parcel });
}

/** A game in its turn phase with exactly these cogs, and no special numbers or tools. */
export function dealt(rows: number[][], parcel = 'teapot', chooser = 0): GameState {
  const top = parcelOf(parcel)?.top ?? 6;
  const s = opened(parcel, rows.length === 4 ? 4 : rows.length);
  s.copies = copiesOf(top).map((_, n) => rows.flat().filter((x) => x === n).length);
  s.boxes = rows.map((numbers, owner) => ({
    owner,
    cogs: numbers.map((n): Cog => ({ n, stopped: false, inked: false, lo: 1, hi: top, not: [] })),
    ties: numbers.slice(1).map(() => null),
    flipped: false,
    counted: s.copies.map(() => null),
  }));
  s.finished = s.copies.flatMap((count, n) => (n > 0 && count === 0 ? [n] : []));
  return Object.assign(s, {
    phase: 'turn', chooser, touchy: [], seals: [], shelf: [], coming: [], clock: 10, clockMax: 12,
    crew: s.crew.map((c) => ({ ...c, used: true })),
  });
}

export const after = (state: GameState, ...actions: Action[]): GameState => actions.reduce(applyAction, state);
