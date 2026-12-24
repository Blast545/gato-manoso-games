// Exact deduction. From what one player sees, works out how likely each number
// is for every hidden cog, counting each way the cogs may have been dealt.
//
// Rows are sorted, so a deal is fixed by how many cogs of each number every box
// holds. We go through the numbers from 1 up; after each, all that matters is
// how far along every box we are. That makes few enough positions to count
// forwards and backwards without any guessing.

import { parcelOf } from './data';
import type { Box, GameState } from './types';

export interface Deduction {
  /** [box][at][number]: probability. Boxes the viewer sees are certain. */
  odds: number[][][];
  /** [box][number][count]: probability that the box holds that many. */
  counts: number[][][];
}

interface Row {
  box: number;
  owner: number;
  length: number;
  /** fits[number][from][to]: may the cogs from..to-1 be exactly those of this number? */
  fits: boolean[][][];
  /** From order along the numbers to place on the table. */
  place: (i: number) => number;
}

interface Comparison {
  row: number;
  at: number;
  row2: number;
  at2: number;
  result: 'lighter' | 'equal';
}

interface Step {
  from: number;
  to: number;
  ways: number;
  /** Where each row stands before and after. */
  before: number[];
  after: number[];
}

const FACTORIAL = [1, 1, 2, 6, 24, 120, 720];

/** Which numbers a cog's own notes and weighings against seen cogs allow. */
function allowances(state: GameState, seen: readonly boolean[]): boolean[][][] {
  const allowed = state.boxes.map((b) =>
    b.cogs.map((c) =>
      state.copies.map(
        (_, n) =>
          n > 0 && (c.n > 0 ? c.n === n : n >= c.lo && n <= c.hi && !c.not.includes(n) && !state.finished.includes(n)),
      ),
    ),
  );
  for (const w of state.weighings) {
    const known = (box: number, at: number): number => (seen[box] ? (state.boxes[box]?.cogs[at]?.n ?? 0) : 0);
    const limit = (box: number, at: number, other: number, result: string): void => {
      const cog = allowed[box]?.[at];
      if (!cog || seen[box]) return;
      cog.forEach((ok, n) => {
        const fits = result === 'equal' ? n === other : result === 'lighter' ? n < other : n > other;
        if (ok && !fits) cog[n] = false;
      });
    };
    const [a, b] = [known(w.box, w.at), known(w.box2, w.at2)];
    if (b > 0) limit(w.box, w.at, b, w.result);
    if (a > 0) limit(w.box2, w.at2, a, w.result === 'lighter' ? 'heavier' : w.result === 'heavier' ? 'lighter' : 'equal');
  }
  return allowed;
}

function rowOf(box: Box, index: number, flipped: boolean, allowed: boolean[][], numbers: number): Row {
  const length = box.cogs.length;
  const place = (i: number): number => (flipped ? length - 1 - i : i);
  const tieAfter = (i: number): string | null => box.ties[flipped ? length - 2 - i : i] ?? null;
  const fits = Array.from({ length: numbers }, (_, n) =>
    Array.from({ length: length + 1 }, (_, from) => {
      const row: boolean[] = new Array<boolean>(length + 1).fill(false);
      const told = box.counted[n] ?? null;
      row[from] = told === null || told === 0;
      // A new number cannot start behind a string that says "same".
      if (n === 0 || (from > 0 && tieAfter(from - 1) === 'same')) return row;
      for (let to = from + 1; to <= length; to++) {
        if (!allowed[place(to - 1)]?.[n]) break;
        if (to - from > 1 && tieAfter(to - 2) === 'different') break;
        row[to] = told === null || told === to - from;
      }
      return row;
    }),
  );
  return { box: index, owner: box.owner, length, fits, place };
}

/** All deals for one guess of which boxes are back to front. */
function countDeals(
  state: GameState,
  rows: Row[],
  left: readonly number[],
  held: readonly number[][],
  comparisons: Comparison[],
  add: (row: Row, before: number, after: number, n: number, weight: number) => void,
): number {
  const sizes = rows.map((r) => r.length + 1);
  const strides = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a * b, 1));
  const total = sizes.reduce((a, b) => a * b, 1);
  const top = state.copies.length - 1;
  const owners = [...new Set(rows.map((r) => r.owner))];

  const steps: Step[][] = [[]];
  const forward: Map<number, number>[] = [new Map([[0, 1]])];
  for (let n = 1; n <= top; n++) {
    const next = new Map<number, number>();
    const here: Step[] = [];
    const wanted = left[n] ?? 0;
    const need = owners.map((o) => held[o]?.[n] ?? 0);
    for (const [from, reached] of forward[n - 1] as Map<number, number>) {
      const before = rows.map((_, i) => Math.floor(from / (strides[i] as number)) % (sizes[i] as number));
      const after = [...before];
      const visit = (i: number, remaining: number, ways: number): void => {
        if (i === rows.length) {
          if (remaining > 0) return;
          for (const [k, owner] of owners.entries()) {
            const want = need[k] as number;
            if (want <= 0) continue;
            const has = rows.reduce(
              (sum, r, j) => sum + (r.owner === owner ? (after[j] as number) - (before[j] as number) : 0),
              0,
            );
            if (has < want) return;
          }
          for (const c of comparisons) {
            const second = c.at2 < (after[c.row2] as number) && c.at2 >= (before[c.row2] as number);
            const first = c.at < (after[c.row] as number) && c.at >= (before[c.row] as number);
            if (c.result === 'equal' ? first !== second : second && c.at >= (before[c.row] as number)) return;
          }
          const to = after.reduce((sum, p, j) => sum + p * (strides[j] as number), 0);
          here.push({ from, to, ways, before, after: [...after] });
          next.set(to, (next.get(to) ?? 0) + reached * ways);
          return;
        }
        const row = rows[i] as Row;
        const start = before[i] as number;
        const fits = row.fits[n]?.[start] as boolean[];
        for (let take = 0; take <= remaining && start + take <= row.length; take++) {
          if (!fits[start + take]) continue;
          after[i] = start + take;
          visit(i + 1, remaining - take, ways / (FACTORIAL[take] ?? 720));
        }
        after[i] = start;
      };
      visit(0, wanted, 1);
    }
    steps.push(here);
    forward.push(next);
  }

  const deals = forward[top]?.get(total - 1) ?? 0;
  if (deals === 0) return 0;
  let backward = new Map<number, number>([[total - 1, 1]]);
  for (let n = top; n >= 1; n--) {
    const previous = new Map<number, number>();
    for (const s of steps[n] as Step[]) {
      const rest = backward.get(s.to);
      if (rest === undefined) continue;
      previous.set(s.from, (previous.get(s.from) ?? 0) + rest * s.ways);
      const weight = (forward[n - 1]?.get(s.from) ?? 0) * s.ways * rest;
      rows.forEach((row, i) => add(row, s.before[i] as number, s.after[i] as number, n, weight));
    }
    backward = previous;
  }
  return deals;
}

/** `state` as `viewer` sees it (see visibility.ts). */
export function deduce(state: GameState, viewer: number): Deduction {
  const numbers = state.copies.length;
  const seen = state.boxes.map((b) => b.owner === viewer || b.cogs.every((c) => c.n > 0));
  const zeros = (n: number): number[] => new Array<number>(n).fill(0);
  const odds = state.boxes.map((b, i) =>
    b.cogs.map((c) => {
      const row = zeros(numbers);
      if (seen[i]) row[c.n] = 1;
      return row;
    }),
  );
  const counts = state.boxes.map((b, i) =>
    state.copies.map((copies, n) => {
      const row = zeros(copies + 1);
      if (seen[i]) row[b.cogs.filter((c) => c.n === n).length] = 1;
      return row;
    }),
  );
  const hidden = state.boxes.flatMap((_, i) => (seen[i] ? [] : [i]));
  if (hidden.length === 0) return { odds, counts };

  const left = state.copies.map(
    (copies, n) =>
      copies - state.boxes.reduce((sum, b, i) => sum + (seen[i] ? b.cogs.filter((c) => c.n === n).length : 0), 0),
  );
  const held = state.held.map((row, player) =>
    row.map((least, n) =>
      state.boxes.reduce(
        (sum, b, i) => sum - (seen[i] && b.owner === player ? b.cogs.filter((c) => c.n === n).length : 0),
        least,
      ),
    ),
  );
  const allowed = allowances(state, seen);
  const mayFlip = parcelOf(state.parcel)?.flips === true;
  const guesses = mayFlip ? 2 ** hidden.length : 1;
  let all = 0;
  for (let guess = 0; guess < guesses; guess++) {
    const rows = hidden.map((box, i) =>
      rowOf(state.boxes[box] as Box, box, ((guess >> i) & 1) === 1, allowed[box] as boolean[][], numbers),
    );
    const comparisons = state.weighings.flatMap((w): Comparison[] => {
      const [row, row2] = [hidden.indexOf(w.box), hidden.indexOf(w.box2)];
      if (row < 0 || row2 < 0) return [];
      const at = rows[row]?.place(w.at) ?? 0;
      const at2 = rows[row2]?.place(w.at2) ?? 0;
      return w.result === 'heavier'
        ? [{ row: row2, at: at2, row2: row, at2: at, result: 'lighter' }]
        : [{ row, at, row2, at2, result: w.result }];
    });
    all += countDeals(state, rows, left, held, comparisons, (row, before, after, n, weight) => {
      const count = counts[row.box]?.[n];
      if (count) count[after - before] = (count[after - before] ?? 0) + weight;
      for (let i = before; i < after; i++) {
        const cog = odds[row.box]?.[row.place(i)];
        if (cog) cog[n] = (cog[n] ?? 0) + weight;
      }
    });
  }
  for (const box of hidden) {
    for (const row of [...(odds[box] ?? []), ...(counts[box] ?? [])]) {
      row.forEach((weight, i) => (row[i] = all > 0 ? weight / all : 0));
    }
  }
  return { odds, counts };
}
