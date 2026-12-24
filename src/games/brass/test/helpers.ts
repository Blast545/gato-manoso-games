import type { CardId, Industry } from '../engine/data';
import { createInitialState } from '../engine/setup';
import type { GameState, Tile } from '../engine/types';
import { configFor } from './selfplay';

/** A fresh game in which player 0 is about to take two actions. */
export function position(change: Partial<GameState> = {}, players = 2): GameState {
  const s = createInitialState(configFor(players, 7), 7);
  const order = s.players.map((_, i) => i);
  return { ...s, order, chooser: 0, orderIndex: 0, round: 2, actionsLeft: 2, ...change };
}

export function tile(owner: number, industry: Industry, level: number, stock = 0, flipped = false): Tile {
  return { owner, industry, level, stock, flipped };
}

export function give(s: GameState, player: number, change: Partial<GameState['players'][number]>): void {
  Object.assign(s.players[player] as object, change);
}

/** Leaves only tiles of this level and up on a player's own board. */
export function advance(s: GameState, player: number, industry: Industry, level: number): void {
  const p = s.players[player];
  if (p) p.mat[industry] = p.mat[industry].filter((l) => l >= level);
}

export const hand = (...cards: CardId[]): { hand: CardId[] } => ({ hand: cards });
