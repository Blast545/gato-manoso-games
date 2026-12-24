// Chooses a move by trying out the rest of the turn: every first move is
// scored, and the most promising ones are played on to the end of the turn.

import { applyLegal, getLegalActions } from '../engine/actions';
import type { Action, GameState } from '../engine/types';
import { WEIGHTS, cardWorth, evaluate } from './evaluate';
import type { Weights } from './evaluate';

export interface BotDecision {
  action: Action;
  reason: string;
}

/** Lines of play kept at each step of the search. */
const WIDTH = 6;
const MAX_STEPS = 10;

/** Any card pays for most actions, so only the least useful one is tried. */
function candidates(s: GameState, w: Weights): Action[] {
  const actions = getLegalActions(s);
  if (s.phase !== 'action') return actions;
  const cheapest = new Map<string, { action: Action; worth: number }>();
  for (const action of actions) {
    let key: string;
    let worth: number;
    if (action.type === 'scout') {
      key = 'scout';
      worth = [action.card, action.card2, action.card3].reduce((n, c) => n + cardWorth(s, c, w), 0);
    } else if ('card' in action) {
      key = JSON.stringify({ ...action, card: null });
      worth = cardWorth(s, action.card, w);
    } else continue;
    const best = cheapest.get(key);
    if (!best || worth < best.worth) cheapest.set(key, { action, worth });
  }
  return [...cheapest.values()].map((c) => c.action);
}

interface Line {
  first: Action;
  state: GameState;
  value: number;
}

export function chooseAction(
  state: GameState,
  me: number,
  weights: Weights = WEIGHTS,
  width: number = WIDTH,
): BotDecision {
  const start: GameState = { ...state, log: [] };
  const options = candidates(start, weights);
  const only = options[0];
  if (!only) throw new Error('no legal action');
  if (options.length === 1) return { action: only, reason: '' };

  const settled = (s: GameState): boolean =>
    s.phase === 'endTurn' || s.phase === 'over' || s.chooser !== me || s.turn !== state.turn;
  const step = (s: GameState, first: Action | null): Line[] =>
    candidates(s, weights).map((action) => {
      const next = applyLegal(s, action);
      next.log = [];
      return { first: first ?? action, state: next, value: evaluate(next, me, weights) };
    });
  const byValue = (a: Line, b: Line): number => b.value - a.value;

  let lines = step(start, null).sort(byValue);
  let best: Line | null = null;
  for (let i = 0; i < MAX_STEPS; i++) {
    const open: Line[] = [];
    for (const line of lines) {
      if (!settled(line.state)) open.push(line);
      else if (!best || line.value > best.value) best = line;
    }
    if (open.length === 0) break;
    lines = open
      .slice(0, width)
      .flatMap((line) => step(line.state, line.first))
      .sort(byValue);
  }
  return { action: (best ?? lines[0])?.first ?? only, reason: '' };
}
