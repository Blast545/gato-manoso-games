import type { GameState } from '../engine/types';

/** Cool for low numbers, warm for high ones, so a row reads at a glance. */
const NUMBER_COLORS = ['', '#8fb8ff', '#6fd0ea', '#66d9b8', '#8edb7d', '#c9dc62', '#f5d94f', '#ffbd4a', '#ff9a56', '#ff8080', '#f58bc4'];
export const numberColor = (n: number): string => NUMBER_COLORS[n] ?? '#f58bc4';

const PLAYER_COLORS = ['#ff9a7a', '#7fd1ff', '#ffd45c', '#a6e08a', '#d9a8ff'];
export const playerColor = (player: number): string => PLAYER_COLORS[player] ?? '#fff';

export const nameOf = (state: GameState, player: number): string => state.config.players[player]?.name ?? 'Player';

/** "4", "4–6", or "3, 5 or 6". */
export function listed(numbers: readonly number[]): string {
  return numbers.length < 2 ? numbers.join('') : `${numbers.slice(0, -1).join(', ')} or ${numbers.at(-1)}`;
}

/** The same in the little space under a cog. */
export function shortly(numbers: readonly number[]): string {
  const [first, last] = [numbers[0], numbers.at(-1)];
  if (first === undefined || first === last) return String(first ?? '');
  return numbers.length === 2 ? `${first} ${last}` : `${first}–${last}`;
}

export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
