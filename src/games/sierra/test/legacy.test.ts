// A game played before land came in fours must go on, saved here or in a room.

import { expect, it } from 'vitest';
import { applyAction } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { rules } from '../rules';
import oldGame from './old-game.json';

const actions = oldGame.actions as Action[];

it('replays an old solo game to the same scores', () => {
  const config = { ...oldGame.config, pieces: 2 } as GameConfig;
  const end = actions.reduce(applyAction, createInitialState(config, config.seed));
  expect(end.phase).toBe('over');
  expect(end.scores).toEqual(oldGame.scores);
});

it('goes on with a room stored in the middle of an old game', () => {
  const stored = oldGame.round.state as unknown as GameState;
  expect(rules.legalActions(stored).length).toBeGreaterThan(0);
  expect(rules.view(stored, 0).lots[0]?.piece.shape).toBe('pair');
  let table = { state: stored, log: [] as never[], trail: { states: [], sealed: false } } as ReturnType<typeof rules.newTable>;
  for (const action of actions.slice(oldGame.round.played)) table = rules.play(table, action, null);
  expect(table.state.scores).toEqual(oldGame.scores);
});

it('lets a bot take over an old game', () => {
  let table = rules.play({ state: oldGame.round.state as unknown as GameState, log: [], trail: { states: [], sealed: false } }, actions[oldGame.round.played] as Action, null);
  while (rules.toMove(table.state) !== null) {
    const move = rules.decide(table.state);
    if (!move) throw new Error('no move');
    table = rules.play(table, move.action, null);
  }
  expect(table.state.round).toBe(16);
});
