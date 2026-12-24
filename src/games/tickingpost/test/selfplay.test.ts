import { describe, expect, it } from 'vitest';
import { applyAction, sealOn, stoppedOf } from '../engine/actions';
import { PARCELS } from '../engine/data';
import { deduce } from '../engine/deduce';
import { createInitialState } from '../engine/setup';
import type { GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { botChooser, configFor, playGame, randomChooser } from './selfplay';

function check(s: GameState): void {
  const cogs = s.boxes.flatMap((b) => b.cogs);
  s.copies.forEach((count, n) => {
    if (n === 0) return;
    expect(cogs.filter((c) => c.n === n)).toHaveLength(count);
    const stopped = stoppedOf(s, n);
    expect(stopped % 2).toBe(0);
    expect(s.finished.includes(n)).toBe(stopped === count);
    if (sealOn(s, n) !== null) expect(stopped).toBe(0);
    s.held.forEach((row, player) => {
      const has = s.boxes.filter((b) => b.owner === player).flatMap((b) => b.cogs).filter((c) => c.n === n).length;
      expect(row[n]).toBeLessThanOrEqual(has);
    });
  });
  for (const c of cogs) {
    expect(c.n >= c.lo && c.n <= c.hi && !c.not.includes(c.n)).toBe(true);
  }
  expect(s.clock).toBeGreaterThanOrEqual(0);
  expect(s.clock).toBeLessThanOrEqual(s.clockMax);
}

describe.each([2, 3, 4, 5])('self-play with %i players', (players) => {
  it('random games finish, hold the invariants and replay exactly', () => {
    for (const { id } of PARCELS) {
      for (let seed = 1; seed <= 6; seed++) {
        const { state, actions } = playGame(players, id, seed, randomChooser(seed), check);
        const again = actions.reduce(applyAction, createInitialState(configFor(players, seed), seed));
        expect(again).toEqual(state);
      }
    }
  });

  it('bots win a fair share, and their counting never rules out the truth', () => {
    let won = 0;
    for (const { id } of PARCELS) {
      for (let seed = 101; seed <= 103; seed++) {
        const { state } = playGame(players, id, seed, botChooser, (s) => {
          if (s.phase === 'over' || s.turns % 4 !== 0) return;
          const { odds } = deduce(getVisibleState(s, s.chooser), s.chooser);
          s.boxes.forEach((b, i) => b.cogs.forEach((c, at) => expect(odds[i]?.[at]?.[c.n]).toBeGreaterThan(0)));
        });
        if (state.won) won++;
      }
    }
    expect(won).toBeGreaterThan(PARCELS.length * 3 * 0.55);
  });
});
