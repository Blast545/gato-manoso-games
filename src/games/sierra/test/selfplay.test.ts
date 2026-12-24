import { describe, expect, it } from 'vitest';
import { applyAction } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import { botChooser, configFor, playGame, randomChooser } from './selfplay';

describe.each([1, 2, 3, 4])('self-play with %i players', (players) => {
  it('random games always finish, hold the invariants and replay exactly', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { state, actions } = playGame(players, seed, randomChooser(seed));
      const again = actions.reduce(applyAction, createInitialState(configFor(players, seed), seed));
      expect(JSON.stringify(again)).toBe(JSON.stringify(state));
    }
  });

  it('bots finish their games with respectable scores', () => {
    const scores = [1, 2].flatMap((seed) => playGame(players, seed, botChooser).state.scores ?? []);
    const average = scores.reduce((n, s) => n + s.total, 0) / scores.length;
    expect(average).toBeGreaterThan(75);
  });
});
