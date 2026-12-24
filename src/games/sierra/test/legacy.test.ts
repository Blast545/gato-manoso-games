// A game that began before every piece was a triangle must go on, saved here or in a room.

import { describe, expect, it } from 'vitest';
import { applyAction } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { rules } from '../rules';
import fourGame from './four-game.json';
import oldGame from './old-game.json';
import threeGame from './three-game.json';

describe.each([
  // Games of two did not say so; the page adds it to them.
  { name: 'twos', config: { ...oldGame.config, pieces: 2 }, game: oldGame, shapes: ['pair'], rounds: 16 },
  { name: 'fours', config: fourGame.config, game: fourGame, shapes: ['diamond', 'wave', 'arch', 'star'], rounds: 9 },
  { name: 'threes of any shape', config: threeGame.config, game: threeGame, shapes: ['row', 'bend', 'clover'], rounds: 10 },
])('a game from when land came in $name', ({ config, game, shapes, rounds }) => {
  const actions = game.actions as Action[];
  const stored = game.round.state as unknown as GameState;
  const table = { state: stored, log: [], trail: { states: [], sealed: false } } as ReturnType<typeof rules.newTable>;

  it('replays to the same scores', () => {
    const start = createInitialState(config as GameConfig, config.seed);
    const end = actions.reduce(applyAction, start);
    expect(end.phase).toBe('over');
    expect(end.scores).toEqual(game.scores);
  });

  it('goes on from a room stored on the way', () => {
    expect(rules.legalActions(stored).length).toBeGreaterThan(0);
    expect(shapes).toContain(rules.view(stored, 0).lots[0]?.piece.shape);
    const end = actions.slice(game.round.played).reduce((t, a) => rules.play(t, a, null), table);
    expect(end.state.scores).toEqual(game.scores);
  });

  it('lets a bot take over', () => {
    let t = rules.play(table, actions[game.round.played] as Action, null);
    while (rules.toMove(t.state) !== null) {
      const move = rules.decide(t.state);
      if (!move) throw new Error('no move');
      t = rules.play(t, move.action, null);
    }
    expect(t.state.round).toBe(rounds);
  });
});
