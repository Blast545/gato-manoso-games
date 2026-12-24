// Picks a move by looking one own action ahead, and a second one for the
// moves that look best: many cards only pay off together.

import { applyAction, getLegalActions } from '../engine/actions';
import { cardOf } from '../engine/data';
import type { Action, GameState } from '../engine/types';
import { evaluate, openingWorth } from './evaluate';

export interface BotDecision {
  action: Action;
  reason: string;
}

const LOOK_DEEPER = 6;
/** Less than this is not worth a turn. */
const WORTHWHILE = 0.1;

function best<T>(items: readonly T[], score: (item: T) => number): [T, number] {
  let top: [T, number] | null = null;
  for (const item of items) {
    const value = score(item);
    if (!top || value > top[1]) top = [item, value];
  }
  if (!top) throw new Error('nothing to choose from');
  return top;
}

function reasonFor(action: Action, s: GameState): string {
  switch (action.type) {
    case 'scrap':
      return 'to pay for something better';
    case 'play':
    case 'claim': {
      const { harvest, points = 0, pointsPer } = cardOf(action.card);
      if (action.type === 'claim' || points > 1 || pointsPer) return 'for the points';
      return harvest ? 'to gather more every hour' : 'for what it can do';
    }
    case 'retire':
      return s.nextLead === null ? 'to lead the next hour' : '';
    default:
      return '';
  }
}

/** `s` is what the player to move may see. */
export function chooseAction(s: GameState): BotDecision {
  const seat = s.chooser;
  const p = s.players[seat];
  const legal = getLegalActions(s);
  if (!p) throw new Error('nobody to move');
  if (s.phase === 'draft' || s.phase === 'pack') {
    const [action] = best(legal, (a) => {
      if (a.type === 'pack') return openingWorth(s, p, a.wrecker, p.hand);
      if (a.type !== 'pick') return 0;
      return Math.max(...p.offers.map((wrecker) => openingWorth(s, p, wrecker, [...p.hand, a.card])));
    });
    return { action, reason: '' };
  }
  /** Rivals are expected to take a storm as it comes. */
  const after = (state: GameState, a: Action): GameState => {
    let next = applyAction(state, a);
    while (next.storm) next = applyAction(next, { type: 'brace' });
    return next;
  };
  if (s.phase === 'lantern') {
    const [action] = best(legal, (a) => {
      const id = a.type === 'lantern' ? a.lantern : '';
      return { pilot: 5, smuggler: 4, guide: 3, reader: 2 }[id] ?? 1;
    });
    return { action, reason: '' };
  }

  if (s.storm) {
    const [action] = best(legal, (a) => evaluate(after(s, a), seat));
    return { action, reason: '' };
  }

  const now = evaluate(s, seat);
  const moves = legal
    .filter((a) => a.type !== 'retire')
    .map((action) => {
      const next = after(s, action);
      return { action, next, value: evaluate(next, seat) };
    })
    .sort((a, b) => b.value - a.value);
  for (const move of moves.slice(0, LOOK_DEEPER)) {
    const again: GameState = { ...move.next, chooser: seat };
    const follow = getLegalActions(again)
      .filter((a) => a.type !== 'retire')
      .map((a) => evaluate(after(again, a), seat));
    move.value += 0.7 * Math.max(0, Math.max(...follow, -Infinity) - move.value);
  }
  moves.sort((a, b) => b.value - a.value);
  const top = moves[0];
  if (top && top.value > now + WORTHWHILE) return { action: top.action, reason: reasonFor(top.action, s) };

  const [action] = best(
    legal.filter((a) => a.type === 'retire'),
    (a) => {
      const next = after(s, a);
      // The last to retire starts the next round; compare lanterns before it.
      const me = next.players[seat];
      if (me) me.retired = true;
      return evaluate({ ...next, round: s.round }, seat);
    },
  );
  return { action, reason: reasonFor(action, s) };
}
