// Turning taps into a move. A plan holds what has been chosen so far; the
// legal actions that still fit say what can be chosen next. No rules here.

import type { CardId } from '../engine/data';
import type { Action } from '../engine/types';

export interface Plan {
  type: Action['type'];
  /** Fields of the action already chosen. */
  chosen: Partial<Record<Field, string | number>>;
}

export type Field = 'route' | 'space' | 'industry' | 'merchant' | 'from' | 'card';

/** What each kind of move needs, in the order it is asked for. */
const FIELDS: Record<Action['type'], readonly Field[]> = {
  build: ['space', 'industry', 'card'],
  network: ['route', 'card'],
  develop: ['industry', 'card'],
  sell: ['space', 'merchant', 'card'],
  loan: ['card'],
  scout: [],
  pass: ['card'],
  moreNetwork: ['route'],
  moreDevelop: ['industry'],
  moreSell: ['space', 'merchant'],
  enough: [],
  take: ['from'],
  gift: ['industry'],
  liquidate: ['space'],
  endTurn: [],
};

const valueOf = (action: Action, field: Field): string | number | null | undefined =>
  (action as unknown as Record<string, string | number | null | undefined>)[field];

export function fitting(legal: readonly Action[], plan: Plan): Action[] {
  return legal.filter(
    (a) =>
      a.type === plan.type &&
      Object.entries(plan.chosen).every(([field, value]) => valueOf(a, field as Field) === value),
  );
}

export type Next =
  | { kind: 'ask'; plan: Plan; field: Field; options: Set<string | number | null> }
  | { kind: 'ready'; action: Action };

/**
 * Where a plan leads: a question, or a complete move. The first question of a
 * move is always asked; later ones only when there is a real choice.
 */
export function follow(legal: readonly Action[], plan: Plan): Next | null {
  const actions = fitting(legal, plan);
  const [first] = actions;
  if (!first) return null;
  const chosen = { ...plan.chosen };
  const fields = FIELDS[plan.type];
  for (const field of fields) {
    if (field in chosen) continue;
    const options = new Set(actions.map((a) => valueOf(a, field) ?? null));
    const [only] = options;
    const opening = Object.keys(chosen).every((f) => f === 'card') && field === fields[0];
    if (options.size === 1 && !opening && only !== null && only !== undefined) {
      chosen[field] = only;
      continue;
    }
    return { kind: 'ask', plan: { ...plan, chosen }, field, options };
  }
  const [action = first] = fitting(legal, { ...plan, chosen });
  return { kind: 'ready', action };
}

/** The scouting move that gives up exactly these cards. */
export function scoutWith(legal: readonly Action[], cards: readonly CardId[]): Action | null {
  const key = [...cards].sort().join();
  return (
    legal.find((a) => a.type === 'scout' && [a.card, a.card2, a.card3].sort().join() === key) ?? null
  );
}
