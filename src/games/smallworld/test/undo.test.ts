// Taking moves back: what stays on the trail, and that every position on it
// is exactly what replaying the shortened action log gives.

import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions } from '../engine/actions';
import { nextInt, seedRng } from 'gato-manoso-template/rng';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { EMPTY_TRAIL, extendTrail, previousPhase } from '../engine/undo';
import type { Trail } from '../engine/undo';

const config = (seed: number): GameConfig => ({
  players: ['A', 'B', 'C'].map((name) => ({ name, controller: 'bot' as const })),
  seed,
});

interface Step {
  before: GameState;
  action: Action;
  after: GameState;
  trail: Trail;
  actions: Action[];
}

/** Plays a random game and hands every step to `visit`. */
function playRandom(seed: number, visit: (step: Step) => void): void {
  let state = createInitialState(config(seed), seed);
  let rng = seedRng(seed ^ 0xabcdef);
  let trail = EMPTY_TRAIL;
  const actions: Action[] = [];
  while (!state.gameOver) {
    const legal = getLegalActions(state);
    const [i, next] = nextInt(rng, legal.length);
    rng = next;
    const action = legal[i] as Action;
    const after = applyAction(state, action);
    trail = extendTrail(trail, state, action, after);
    actions.push(action);
    visit({ before: state, action, after, trail, actions });
    state = after;
  }
}

describe('taking moves back', () => {
  it('lands on the position that replaying the shortened log gives', () => {
    let checked = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const replayed = [createInitialState(config(seed), seed)];
      playRandom(seed, ({ action, trail, actions }) => {
        replayed.push(applyAction(replayed[replayed.length - 1] as GameState, action));
        const oldest = trail.states[0];
        if (!oldest) return;
        const kept = actions.length - trail.states.length;
        expect(JSON.stringify(oldest)).toBe(JSON.stringify(replayed[kept]));
        checked++;
      });
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('never reaches past a die, a discovery or another player', () => {
    let rolls = 0;
    let discoveries = 0;
    for (let seed = 1; seed <= 40; seed++) {
      playRandom(seed, ({ before, action, after, trail }) => {
        // Checked by hand: an expect() per position takes over a minute.
        const reachable = trail.states.every(
          (s) =>
            s.chooser === after.chooser &&
            s.activePlayer === after.activePlayer &&
            s.turn === after.turn &&
            s.markerDeck.length === after.markerDeck.length,
        );
        if (!reachable) throw new Error(`seed ${seed}: the trail reaches too far back`);
        const rolled = action.type === 'finalConquest' || action.type === 'wispConquer';
        const discovered = after.markerDeck.length < before.markerDeck.length;
        if (rolled || discovered) expect(trail).toEqual({ states: [], sealed: true });
        if (rolled) rolls++;
        if (discovered) discoveries++;
        // Checked by the turn passing, not by finishTurn: a player whose own
        // troops fled the Balrog still places them after it.
        if (after.activePlayer !== before.activePlayer) expect(trail).toEqual(EMPTY_TRAIL);
      });
    }
    expect(rolls).toBeGreaterThan(0);
    expect(discoveries).toBeGreaterThan(0);
  });

  it('leads back through the phases of a turn', () => {
    let state = createInitialState(config(777), 777);
    let trail = EMPTY_TRAIL;
    const act = (action: Action): void => {
      const after = applyAction(state, action);
      trail = extendTrail(trail, state, action, after);
      state = after;
    };
    expect(previousPhase(trail, state)).toBeNull();
    act({ type: 'pickCombo', combo: 0 });
    expect(previousPhase(trail, state)).toEqual({ index: 0, phase: 'pickCombo' });
    act({ type: 'beginConquest' });
    expect(previousPhase(trail, state)).toEqual({ index: 1, phase: 'startTurn' });
    act({ type: 'endConquest' });
    expect(previousPhase(trail, state)).toEqual({ index: 2, phase: 'conquest' });
  });
});
