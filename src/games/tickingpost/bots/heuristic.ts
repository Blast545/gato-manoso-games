// A teammate that counts carefully (engine/deduce.ts) and weighs a call
// against leaving a clue. It works only from what its own seat may see.

import { getLegalActions, isOpen } from '../engine/actions';
import { COFFEE_TICKS, COST, PARCELS } from '../engine/data';
import type { ToolId } from '../engine/data';
import { deduce } from '../engine/deduce';
import type { Deduction } from '../engine/deduce';
import type { Action, Cog, GameState } from '../engine/types';

type Of<T extends Action['type']> = Extract<Action, { type: T }>;
const only = <T extends Action['type']>(actions: Action[], type: T): Of<T>[] =>
  actions.filter((a): a is Of<T> => a.type === type);

/** The best of a list, and its score. */
function best<T>(items: readonly T[], score: (item: T) => number): { item: T; score: number } | null {
  let top: { item: T; score: number } | null = null;
  for (const item of items) {
    const s = score(item);
    if (!top || s > top.score) top = { item, score: s };
  }
  return top;
}

/** How open a question is: 0 when the answer is certain. */
const doubt = (chances: readonly number[]): number =>
  chances.reduce((sum, p) => (p > 0 ? sum - p * Math.log2(p) : sum), 0);

/**
 * Roughly what everyone else can tell about each of a box's cogs from notes,
 * stamps and strings: the numbers from `lo` to `hi`.
 */
function publicRanges(state: GameState, box: number): { lo: number; hi: number }[] {
  const b = state.boxes[box];
  if (!b) return [];
  const top = state.copies.length - 1;
  const range = (c: Cog): { lo: number; hi: number } =>
    isOpen(c) ? { lo: c.n, hi: c.n } : { lo: c.lo, hi: c.hi };
  const out = b.cogs.map(range);
  // Boxes that may be back to front tell nothing about their neighbours.
  if (b.flipped !== false || state.boxes.some((o) => o.flipped !== false)) return out;
  for (let i = 1; i < out.length; i++) {
    const [a, c] = [out[i - 1], out[i]];
    if (a && c) c.lo = Math.max(c.lo, a.lo + (b.ties[i - 1] === 'different' ? 1 : 0));
  }
  for (let i = out.length - 2; i >= 0; i--) {
    const [a, c] = [out[i], out[i + 1]];
    if (a && c) a.hi = Math.min(a.hi, c.hi - (b.ties[i] === 'different' ? 1 : 0), top);
  }
  return out;
}

/** The string that tells the others most. */
function bestTie(state: GameState, ties: Of<'tie'>[]): Of<'tie'> | null {
  const ranges = state.boxes.map((_, i) => publicRanges(state, i));
  return (
    best(ties, ({ box, at }) => {
      const cogs = state.boxes[box]?.cogs;
      const [a, b] = [cogs?.[at], cogs?.[at + 1]];
      const [ra, rb] = [ranges[box]?.[at], ranges[box]?.[at + 1]];
      if (!a || !b || !ra || !rb) return 0;
      const room = ra.hi - ra.lo + (rb.hi - rb.lo);
      if (a.n === b.n) {
        // Joining equal cogs is worth most when one of them has other strings.
        return room + 4;
      }
      // A big step is a surprise; a small one is what everybody expects.
      return room * 0.6 + Math.abs(a.n - b.n);
    })?.item ?? null
  );
}

function chooseTool(state: GameState, legal: Action[], odds: Deduction, call: number, desperate: boolean): Action | null {
  const kinds = new Set<ToolId>(
    legal.flatMap((a) => ('from' in a ? [a.type] : [])),
  );
  if (kinds.has('coffee') && state.clockMax - state.clock >= COFFEE_TICKS) return only(legal, 'coffee')[0] ?? null;
  // The rest is for turns without a safe move.
  if (call > (desperate ? 0.85 : 0.6)) {
    return kinds.has('oil') && desperate && call < 0.99 ? (only(legal, 'oil')[0] ?? null) : null;
  }
  if (kinds.has('scale')) {
    // Weigh a teammate's cog against one of my own.
    const me = state.chooser;
    const pick = best(only(legal, 'scale'), (a) => {
      const [x, y] = [state.boxes[a.box], state.boxes[a.box2]];
      if (!x || !y || (x.owner === me) === (y.owner === me)) return 0;
      const mine = x.owner === me ? x.cogs[a.at] : y.cogs[a.at2];
      const theirs = (x.owner === me ? odds.odds[a.box2]?.[a.at2] : odds.odds[a.box]?.[a.at]) ?? [];
      const n = mine?.n ?? 0;
      const equal = theirs[n] ?? 0;
      const below = theirs.slice(0, n).reduce((s, p) => s + p, 0);
      return doubt([equal, below, 1 - equal - below]) + equal;
    });
    if (pick && pick.score > 1) return pick.item;
  }
  if (kinds.has('fork')) {
    const mine = new Set(only(legal, 'call').map((a) => a.n));
    const pick = best(only(legal, 'fork'), (a) => doubt(odds.counts[a.box]?.[a.n] ?? []) * (mine.has(a.n) ? 1.4 : 1));
    if (pick && pick.score > 0.9) return pick.item;
  }
  if (kinds.has('stamp')) {
    const ranges = state.boxes.map((_, i) => publicRanges(state, i));
    const pick = best(only(legal, 'stamp'), (a) => {
      const b = state.boxes[a.box];
      const r = ranges[a.box]?.[a.at];
      const n = b?.cogs[a.at]?.n ?? 0;
      // Being far from where one would expect it makes a stamp worth more.
      const usual = 1 + ((a.at + 0.5) / (b?.cogs.length ?? 1)) * (state.copies.length - 1);
      return r ? r.hi - r.lo + Math.abs(n - usual) : 0;
    });
    if (pick && pick.score > 3) return pick.item;
  }
  if (kinds.has('twine')) return only(legal, 'twine')[0] ?? null;
  return kinds.has('oil') ? (only(legal, 'oil')[0] ?? null) : null;
}

/** `state` as the chooser sees it. */
export function chooseAction(state: GameState): Action {
  const legal = getLegalActions(state);
  const first = legal[0];
  if (!first) throw new Error('no legal action');
  if (state.phase === 'choose') {
    return { type: 'open', parcel: PARCELS[state.config.players.length % 4]?.id ?? 'teapot' };
  }
  if (state.phase === 'tie') return bestTie(state, only(legal, 'tie')) ?? first;

  const finish = only(legal, 'finish')[0];
  if (finish) return finish;

  const known = deduce(state, state.chooser);
  const touchy = (box: number, at: number, n: number): number =>
    state.touchy.reduce((sum, t) => sum + (t === n ? 0 : (known.odds[box]?.[at]?.[t] ?? 0)), 0);
  const chance = (a: Of<'call'>): number => known.odds[a.box]?.[a.at]?.[a.n] ?? 0;
  const loss = (a: Of<'call'>): number => {
    if (state.oiled) return 0;
    const hot = touchy(a.box, a.at, a.n);
    return (1 - chance(a) - hot) * COST.miss + hot * COST.touchy;
  };
  const call = best(only(legal, 'call'), (a) => 2 * chance(a) - loss(a));
  const p = call ? chance(call.item) : 0;
  if (call && p > 0.999) return call.item;

  const running = state.boxes.reduce((sum, b) => sum + b.cogs.filter((c) => !c.stopped).length, 0);
  const desperate = state.clock <= COST.miss + (state.touchy.length > 0 ? 2 : 0);
  if (!state.oiled) {
    const tool = chooseTool(state, legal, known, p, desperate || running <= 8);
    if (tool) return tool;
  }
  // Leaving a clue costs less than a wrong call, but stops nothing.
  const tie = bestTie(state, only(legal, 'tie'));
  if (tie && state.clock > COST.tie && call && !state.oiled && call.score < -0.35) return tie;
  if (call) return call.item;
  return only(legal, 'wait')[0] ?? tie ?? first;
}
