// Small World's reinforcement die, on the shared random numbers.

import { nextInt } from 'gato-manoso-template/rng';
import type { RngState } from 'gato-manoso-template/rng';

/** Reinforcement die: faces 0, 0, 0, 1, 2, 3 (see ASSUMPTIONS A2). */
export function rollReinforcementDie(state: RngState): [number, RngState] {
  const faces = [0, 0, 0, 1, 2, 3] as const;
  const [i, s] = nextInt(state, 6);
  return [faces[i] as number, s];
}

/** P(reinforcement die >= n) for shortfall n in 1..3 (faces 0,0,0,1,2,3). */
export function dieSuccessProbability(shortfall: number): number {
  if (shortfall <= 0) return 1;
  if (shortfall === 1) return 3 / 6;
  if (shortfall === 2) return 2 / 6;
  if (shortfall === 3) return 1 / 6;
  return 0;
}
