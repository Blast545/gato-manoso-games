// Questions about a position. Nothing here changes it.

import { ANCHOR, COMMON, ESSENCES, FIRST_AWAY, cardOf } from './data';
import type { Bundle, Card, Counted, Essence, Passive, Power } from './data';
import type { GameState, Player, Purse } from './types';

/** Before the first hour, while everyone chooses cards in secret. */
export const isPacking = (state: GameState): boolean => state.phase === 'draft' || state.phase === 'pack';

/** Everything that works for a player right now. */
export function inPlay(p: Player): string[] {
  return [p.wrecker, p.lantern, ...p.table].filter((id) => id !== null);
}

export const passivesOf = (p: Player): Passive[] =>
  inPlay(p).flatMap((id) => cardOf(id).passives ?? []);

/** The cards this player could tire to ignore a storm. */
export const sheltersOf = (state: GameState, p: Player): string[] =>
  inPlay(p).filter(
    (id) => !state.tired.includes(id) && (cardOf(id).passives ?? []).some((x) => x.type === 'ward'),
  );

export const fits = (card: Card, what: Counted): boolean =>
  card.group === what || card.kind === what;

export const amount = (bundle: Bundle, essence: Essence): number => bundle[essence] ?? 0;

export const sizeOf = (bundle: Bundle): number =>
  ESSENCES.reduce((n, e) => n + amount(bundle, e), 0);

/** The cost of a card for this player, after discounts. */
export function costFor(p: Player, card: Card): Bundle {
  const cost: Bundle = { ...card.cost };
  for (const passive of passivesOf(p)) {
    if (passive.type !== 'less' || !fits(card, passive.what)) continue;
    for (const e of ESSENCES) {
      if (cost[e]) cost[e] = Math.max(0, cost[e] - amount(passive.off, e));
    }
  }
  return cost;
}

/**
 * What leaves the purse to pay this, with pearls standing in for what is
 * missing; null when even they do not reach.
 */
export function payment(purse: Purse, cost: Bundle): Bundle | null {
  const paid: Bundle = {};
  let pearls = amount(cost, 'pearl');
  for (const e of COMMON) {
    const need = amount(cost, e);
    const own = Math.min(need, purse[e]);
    if (own > 0) paid[e] = own;
    pearls += need - own;
  }
  if (pearls > purse.pearl) return null;
  if (pearls > 0) paid.pearl = pearls;
  return paid;
}

export const isUncovered = (state: GameState, id: string): boolean =>
  (cardOf(id).depth ?? 0) <= state.round;

/** Moss holds things fast: a storm takes one each time, or else two other essences. */
export function stormLoss(purse: Purse, strength: number): Bundle {
  const anchored = Math.min(strength, purse[ANCHOR]);
  const left = { ...purse, [ANCHOR]: 0 };
  const lost: Bundle = anchored > 0 ? { [ANCHOR]: anchored } : {};
  for (let i = 0; i < 2 * (strength - anchored); i++) {
    const most = COMMON.reduce((a, b) => (left[b] > left[a] ? b : a));
    if (left[most] === 0) break;
    left[most]--;
    lost[most] = (lost[most] ?? 0) + 1;
  }
  return lost;
}

/** The rivals a storm of this player would reach. */
export const stormTargets = (state: GameState, from: number): number[] =>
  state.players.flatMap((p, i) => (i !== from && !p.retired ? [i] : []));

/** What this player's cards bring at the start of a round. */
export function harvestOf(p: Player, purse: Purse = p.purse): Bundle {
  const total: Bundle = {};
  for (const id of inPlay(p)) {
    for (const { gain, per } of cardOf(id).harvest ?? []) {
      const times = per ? Math.min(per.max, Math.floor(purse[per.essence] / per.each)) : 1;
      for (const e of ESSENCES) {
        const n = amount(gain, e) * times;
        if (n > 0) total[e] = (total[e] ?? 0) + n;
      }
    }
  }
  return total;
}

/** The points a card gives this player, lamps included. */
export function pointsFrom(state: GameState, p: Player, id: string): number {
  const { points = 0, pointsPer } = cardOf(id);
  const counted = pointsPer
    ? p.table.filter((other) => fits(cardOf(other), pointsPer.what)).length * pointsPer.points
    : 0;
  return points + counted + (state.lamps[id] ?? 0);
}

export function pointsOf(state: GameState, player: number): number {
  const p = state.players[player];
  if (!p) return 0;
  const first = state.nextLead === player ? FIRST_AWAY : 0;
  return inPlay(p).reduce((n, id) => n + pointsFrom(state, p, id), first);
}

/** Breaks ties: what the purse is worth, a pearl counting double. */
export const purseWorth = (p: Player): number => sizeOf(p.purse) + p.purse.pearl;

/** Players from first to last. */
export function ranking(state: GameState): number[] {
  const score = (i: number): number => {
    const p = state.players[i];
    return pointsOf(state, i) * 1000 + (p ? purseWorth(p) : 0);
  };
  return state.players.map((_, i) => i).sort((a, b) => score(b) - score(a) || a - b);
}

/** More than one when even the purses are equal. */
export function winners(state: GameState): number[] {
  const best = ranking(state)[0] ?? 0;
  const same = (i: number): boolean => {
    const [a, b] = [state.players[i], state.players[best]];
    return !!a && !!b && pointsOf(state, i) === pointsOf(state, best) && purseWorth(a) === purseWorth(b);
  };
  return state.players.flatMap((_, i) => (same(i) ? [i] : []));
}

export const canWake = (id: string): boolean => (cardOf(id).powers ?? []).some((x) => x.wake);

/** The tired cards that a power on `source` could wake. */
export function wakeable(state: GameState, p: Player, source: string, power: Power): string[] {
  const { wake } = power;
  if (!wake) return [];
  return inPlay(p).filter(
    (id) =>
      id !== source &&
      state.tired.includes(id) &&
      !canWake(id) &&
      (wake === 'any' || fits(cardOf(id), wake)),
  );
}

/** What is still missing to pay a cost, after spending every pearl on it. */
export function shortage(purse: Purse, cost: Bundle): Bundle {
  let pearls = purse.pearl - amount(cost, 'pearl');
  const missing: Bundle = pearls < 0 ? { pearl: -pearls } : {};
  for (const e of COMMON) {
    const gap = Math.max(0, amount(cost, e) - purse[e]);
    const covered = Math.min(gap, Math.max(0, pearls));
    pearls -= covered;
    if (gap > covered) missing[e] = gap - covered;
  }
  return missing;
}
