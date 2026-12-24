import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions, sealOn } from '../engine/actions';
import { PARCELS, copiesOf } from '../engine/data';
import { deduce } from '../engine/deduce';
import { createInitialState } from '../engine/setup';
import { getVisibleState } from '../engine/visibility';
import { after, dealt, opened } from './helpers';
import { configFor } from './selfplay';

const types = (state: Parameters<typeof getLegalActions>[0]): Set<string> =>
  new Set(getLegalActions(state).map((a) => a.type));

describe('opening a parcel', () => {
  it('is up to the first person at the table', () => {
    const config = configFor(3, 1);
    config.players[1] = { name: 'Ana', controller: 'human' };
    const s = createInitialState(config, 1);
    expect(s.chooser).toBe(1);
    expect(getLegalActions(s)).toHaveLength(PARCELS.length);
  });

  it('deals every cog into sorted boxes, two each when two play', () => {
    for (const players of [2, 3, 4, 5]) {
      const s = opened('cactus', players);
      expect(s.boxes.map((b) => b.owner)).toEqual(players === 2 ? [0, 1, 0, 1] : [0, 1, 2, 3, 4].slice(0, players));
      for (const b of s.boxes) expect(b.cogs.map((c) => c.n)).toEqual(b.cogs.map((c) => c.n).sort((x, y) => x - y));
      expect(s.boxes.flatMap((b) => b.cogs)).toHaveLength(40);
    }
    expect(copiesOf(6)).toEqual([0, 2, 4, 6, 6, 4, 2]);
    expect(copiesOf(9)).toEqual([0, 2, 4, 4, 4, 6, 4, 4, 4, 2]);
  });

  it('has everyone tie one string for free, then the captain starts', () => {
    let s = opened('cactus', 3);
    for (let i = 0; i < 3; i++) {
      expect(s.phase).toBe('tie');
      expect(s.chooser).toBe(i);
      expect(types(s)).toEqual(new Set(['tie']));
      s = applyAction(s, { type: 'tie', box: i, at: 0 });
      const box = s.boxes[i];
      expect(box?.ties[0]).toBe(box?.cogs[0]?.n === box?.cogs[1]?.n ? 'same' : 'different');
    }
    expect(s).toMatchObject({ phase: 'turn', chooser: 0, clock: s.clockMax, turns: 0 });
  });
});

describe('a call', () => {
  const start = dealt([[1, 2, 4], [2, 3, 4], [1, 3, 4, 4]]);

  it('stops both cogs when it is right', () => {
    const s = after(start, { type: 'call', box: 1, at: 0, n: 2 });
    expect(s.boxes[0]?.cogs[1]?.stopped).toBe(true);
    expect(s.boxes[1]?.cogs[0]?.stopped).toBe(true);
    expect(s).toMatchObject({ clock: 10, chooser: 1, misses: 0 });
    expect(s.finished).toContain(2);
  });

  it('leaves a note and costs two minutes when it is wrong', () => {
    const s = after(start, { type: 'call', box: 2, at: 1, n: 1 });
    expect(s.boxes[2]?.cogs[1]).toMatchObject({ lo: 2, stopped: false });
    expect(s).toMatchObject({ clock: 8, chooser: 1, misses: 1 });
    expect(s.held[0]?.[1]).toBe(1);
    const lower = after(start, { type: 'call', box: 2, at: 0, n: 4 });
    expect(lower.boxes[2]?.cogs[0]?.hi).toBe(3);
    // The same number, or one the note rules out, cannot be called there again.
    expect(getLegalActions({ ...s, chooser: 0 })).not.toContainEqual({ type: 'call', box: 2, at: 1, n: 1 });
  });

  it('needs a number of your own, on a teammate’s cog', () => {
    for (const action of [
      { type: 'call', box: 1, at: 1, n: 3 },
      { type: 'call', box: 0, at: 1, n: 2 },
    ] as const) expect(() => applyAction(start, action)).toThrow('illegal');
  });

  it('costs four minutes on a touchy cog, and shows which kind it was', () => {
    const touchy = { ...start, touchy: [3] };
    const hot = after(touchy, { type: 'call', box: 1, at: 1, n: 2 });
    expect(hot.clock).toBe(6);
    expect(hot.boxes[1]?.cogs[1]?.not).toEqual([1, 2, 4, 5, 6]);
    const cold = after(touchy, { type: 'call', box: 2, at: 2, n: 2 });
    expect(cold.clock).toBe(8);
    expect(cold.boxes[2]?.cogs[2]?.not).toEqual([3]);
  });

  it('gives another turn once oiled, if it is right', () => {
    const oiled = after({ ...start, shelf: ['oil'] }, { type: 'oil', from: 'shelf' });
    const right = after(oiled, { type: 'call', box: 1, at: 0, n: 2 });
    expect(right).toMatchObject({ chooser: 0, turns: 0, oiled: false, shelf: [] });
    expect(after(right, { type: 'call', box: 1, at: 2, n: 4 }).chooser).toBe(1);
    const wrong = after(oiled, { type: 'call', box: 1, at: 1, n: 2 });
    expect(wrong).toMatchObject({ chooser: 1, turns: 1, clock: 8, oiled: false });
  });

  it('gets only a "no" in a parcel without hints', () => {
    const s = after({ ...start, parcel: 'snow' }, { type: 'call', box: 1, at: 1, n: 2 });
    expect(s.boxes[1]?.cogs[1]).toMatchObject({ lo: 1, hi: 6, not: [2] });
  });
});

describe('the end of a number', () => {
  it('can be made alone when you hold all that still run', () => {
    const s = dealt([[1, 1, 2], [2, 3], [3, 3, 3]]);
    expect(getLegalActions(s)).toContainEqual({ type: 'finish', n: 1 });
    const done = after({ ...s, coming: ['oil'] }, { type: 'finish', n: 1 });
    expect(done.finished).toContain(1);
    expect(done.shelf).toEqual(['oil']);
    // Not while somebody else holds one.
    expect(getLegalActions({ ...s, chooser: 2 })).not.toContainEqual({ type: 'finish', n: 3 });
  });

  it('opens seals, and the sealed number cannot be called before', () => {
    const s = { ...dealt([[1, 1, 2], [2, 3, 3], [3, 3]]), finished: [4, 5, 6], seals: [{ n: 2, after: 4 }] };
    expect(sealOn(s, 2)).toBe(4);
    expect(getLegalActions(s).some((a) => a.type === 'call' && a.n === 2)).toBe(false);
    const open = after(s, { type: 'finish', n: 1 });
    expect(sealOn(open, 2)).toBe(null);
    expect(getLegalActions(open)).toContainEqual({ type: 'call', box: 0, at: 2, n: 2 });
  });

  it('wins the game, and leaves out players who are done', () => {
    let s = dealt([[1, 2], [1], [2]]);
    s = after(s, { type: 'call', box: 1, at: 0, n: 1 });
    expect(s.chooser).toBe(2);
    s = after(s, { type: 'call', box: 0, at: 1, n: 2 });
    expect(s).toMatchObject({ phase: 'over', won: true });
    expect(getLegalActions(s)).toEqual([]);
  });
});

describe('the clock', () => {
  const start = dealt([[1, 2, 3], [1, 2, 4], [3, 4]]);

  it('runs a minute a round, or two in a hurry', () => {
    const round = (parcel: string): number =>
      after({ ...start, parcel }, { type: 'call', box: 1, at: 0, n: 1 }, { type: 'call', box: 0, at: 1, n: 2 }, { type: 'call', box: 0, at: 2, n: 3 }).clock;
    expect(round('teapot')).toBe(9);
    expect(round('fish')).toBe(8);
  });

  it('charges a minute for a string, and ends the game at midnight', () => {
    expect(after(start, { type: 'tie', box: 0, at: 0 }).clock).toBe(9);
    const s = after({ ...start, clock: 2 }, { type: 'call', box: 1, at: 1, n: 1 });
    expect(s).toMatchObject({ clock: 0, phase: 'over', won: false });
  });

  it('lets only those wait who cannot stop anything', () => {
    expect(types(start).has('wait')).toBe(false);
    const s = { ...start, seals: [{ n: 3, after: 5 }, { n: 4, after: 5 }], chooser: 2 };
    expect(types(s)).toEqual(new Set(['tie', 'wait']));
  });
});

describe('tools', () => {
  const start = dealt([[1, 2, 3], [1, 2, 2, 4], [3, 4]]);

  it('do not end the turn and are used once', () => {
    const own = { ...start, crew: start.crew.map(() => ({ tool: 'fork' as const, used: false })) };
    const s = after(own, { type: 'fork', from: 'own', box: 1, n: 2 });
    expect(s.boxes[1]?.counted[2]).toBe(2);
    expect(s.chooser).toBe(0);
    expect(types(s).has('fork')).toBe(false);
  });

  it('do what they say', () => {
    const s = after(
      { ...start, shelf: ['key', 'stamp', 'twine', 'scale'] },
      { type: 'key', from: 'shelf' },
      { type: 'stamp', from: 'shelf', box: 0, at: 2 },
      { type: 'twine', from: 'shelf', box: 0 },
      { type: 'scale', from: 'shelf', box: 0, at: 1, box2: 1, at2: 3 },
    );
    expect(s.clock).toBe(12);
    expect(s.boxes[0]?.cogs[2]?.inked).toBe(true);
    expect(s.boxes[0]?.ties).toEqual(['different', 'different']);
    expect(s.weighings[0]?.result).toBe('lighter');
    expect(s.shelf).toEqual([]);
  });
});

describe('what a player sees', () => {
  it('is their own cogs, the open ones, and no seed', () => {
    for (const players of [2, 5]) {
      const s = opened('mask', players, 7);
      (s.boxes[1]?.cogs[0] as { inked: boolean }).inked = true;
      for (const viewer of [-1, 0, 1]) {
        const seen = getVisibleState(s, viewer);
        expect(seen).toMatchObject({ rng: 0, config: { seed: 0 } });
        seen.boxes.forEach((b, i) => {
          if (b.owner === viewer) return expect(b).toEqual(s.boxes[i]);
          expect(b.flipped).toBe(null);
          for (const c of b.cogs) if (!c.inked) expect(c.n).toBe(0);
        });
      }
      // The screen offers the same moves as the server.
      expect(getLegalActions(getVisibleState(s, s.chooser))).toEqual(getLegalActions(s));
    }
  });
});

describe('deduction', () => {
  /** Every way to deal the hidden cogs, one by one. */
  function byHand(rows: number[][], fits: (rows: number[][]) => boolean): number[][][] {
    const pool = rows.slice(1).flat();
    const [a = [], b = []] = rows.slice(1);
    const seen = [a, b].map((r) => r.map(() => new Array<number>(7).fill(0)));
    let all = 0;
    for (let mask = 0; mask < 1 << pool.length; mask++) {
      const first = pool.filter((_, i) => mask & (1 << i)).sort();
      if (first.length !== a.length) continue;
      const second = pool.filter((_, i) => !(mask & (1 << i))).sort();
      if (!fits([rows[0] ?? [], first, second])) continue;
      all++;
      [first, second].forEach((r, i) => r.forEach((n, at) => ((seen[i]?.[at] as number[])[n] as number)++));
    }
    return seen.map((r) => r.map((c) => c.map((n) => n / all)));
  }
  const rows = [[1, 2, 3, 3], [1, 2, 2, 4, 4], [2, 3, 4, 4, 5, 5]];
  const compare = (state: ReturnType<typeof dealt>, fits: (rows: number[][]) => boolean): void => {
    const { odds } = deduce(getVisibleState(state, 0), 0);
    byHand(rows, fits).forEach((r, i) =>
      r.forEach((c, at) => c.forEach((p, n) => expect(odds[i + 1]?.[at]?.[n]).toBeCloseTo(p, 9))),
    );
  };

  it('agrees with counting every deal', () => compare(dealt(rows), () => true));

  it('takes in notes, strings, forks, weighings and calls', () => {
    const s = dealt(rows);
    const b = s.boxes;
    Object.assign(b[1]?.cogs[2] ?? {}, { hi: 3 });
    b[1]?.ties.splice(1, 1, 'same');
    b[2]?.ties.splice(0, 1, 'different');
    b[2]?.counted.splice(4, 1, 2);
    s.weighings = [
      { box: 1, at: 3, box2: 2, at2: 1, result: 'heavier' },
      { box: 0, at: 1, box2: 2, at2: 0, result: 'equal' },
      { box: 1, at: 4, box2: 2, at2: 3, result: 'equal' },
    ];
    (s.held[2] as number[])[5] = 1;
    compare(s, ([, x = [], y = []]) =>
      (x[2] ?? 0) <= 3 && x[1] === x[2] && y[0] !== y[1] && y.filter((n) => n === 4).length === 2 &&
      (x[3] ?? 0) > (y[1] ?? 0) && y[0] === 2 && x[4] === y[3] && y.includes(5));
  });

  it('considers boxes packed back to front', () => {
    const s = { ...dealt(rows), parcel: 'mask' };
    const flipped = [...(rows[1] ?? [])].reverse();
    s.boxes[1]?.cogs.forEach((c, i) => (c.n = flipped[i] ?? 0));
    const seen = getVisibleState(s, 0);
    const { odds } = deduce(seen, 0);
    odds[1]?.[0]?.forEach((p, n) => expect(p).toBeCloseTo(odds[1]?.[4]?.[n] ?? -1, 9));
    Object.assign(seen.boxes[1]?.cogs[0] ?? {}, { n: 4, inked: true });
    Object.assign(seen.boxes[1]?.cogs[4] ?? {}, { n: 1, inked: true });
    expect(deduce(seen, 0).odds[1]?.[3]?.[5]).toBe(0);
  });
});
