import { describe, expect, it } from 'vitest';
import { applyAction } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import { botChooser, configFor, playGame, randomChooser } from './selfplay';

describe.each([2, 3, 4])('self-play with %i players', (players) => {
  it('random games always finish, hold the invariants and replay exactly', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { state, actions } = playGame(players, seed, randomChooser(seed));
      const again = actions.reduce(applyAction, createInitialState(configFor(players, seed), seed));
      expect(JSON.stringify(again)).toBe(JSON.stringify(state));
    }
  });

  it('bots finish their games with respectable scores', () => {
    const games = 4;
    let total = 0;
    for (let seed = 1; seed <= games; seed++) {
      const { state } = playGame(players, seed, botChooser);
      total += state.players.reduce((n, p) => n + p.vp, 0) / players;
    }
    expect(total / games).toBeGreaterThan(80);
  });
});
