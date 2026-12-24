import { describe, expect, it } from 'vitest';
import { applyAction } from '../engine/actions';
import { GOAL } from '../engine/data';
import { pointsOf, winners } from '../engine/queries';
import { createInitialState } from '../engine/setup';
import { botChooser, configFor, playGame, randomChooser } from './selfplay';

describe.each([2, 3, 4])('self-play with %i players', (players) => {
  it('random games always finish, hold the invariants and replay exactly', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const { state, actions } = playGame(players, seed, randomChooser(seed));
      const again = actions.reduce(applyAction, createInitialState(configFor(players, seed), seed));
      expect(JSON.stringify(again)).toBe(JSON.stringify(state));
    }
  });

  it('bots nearly always reach the goal before the sea returns', () => {
    let reached = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { state } = playGame(players, seed, botChooser);
      if (Math.max(...state.players.map((_, i) => pointsOf(state, i))) >= GOAL) reached++;
    }
    expect(reached).toBeGreaterThanOrEqual(10);
  });
});

it('a bot beats random play', () => {
  let won = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const random = randomChooser(seed);
    const { state } = playGame(2, seed, (s) => (s.chooser === seed % 2 ? botChooser(s) : random(s)));
    if (winners(state).includes(seed % 2)) won++;
  }
  expect(won).toBeGreaterThanOrEqual(19);
});
