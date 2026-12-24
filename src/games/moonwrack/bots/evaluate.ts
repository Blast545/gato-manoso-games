// How good a position looks to one player, in units of about one essence.

import { COMMON, ESSENCES, FIRST_AWAY, GOAL, LAST_ROUND, cardOf } from '../engine/data';
import type { Bundle, Card, Passive, Power } from '../engine/data';
import {
  amount, costFor, fits, inPlay, payment, pointsOf, stormTargets,
} from '../engine/queries';
import type { GameState, Player } from '../engine/types';

const PEARL = 1.9;

const worth = (bundle: Bundle): number =>
  ESSENCES.reduce((n, e) => n + amount(bundle, e) * (e === 'pearl' ? PEARL : 1), 0);

/** Harvests still to come, going by how close the leader is. */
export function roundsToCome(s: GameState): number {
  const best = Math.max(...s.players.map((_, i) => pointsOf(s, i)));
  if (best >= GOAL) return 0;
  return Math.min(LAST_ROUND - s.round, Math.max(0.6, (GOAL - best) / 2.4));
}

interface Outlook {
  rounds: number;
  point: number;
  rivals: number;
}

const outlook = (s: GameState, rivals: number): Outlook => {
  const rounds = roundsToCome(s);
  return { rounds, rivals, point: rounds === 0 ? 12 : 3 + 3 / (rounds + 0.5) };
};

/** One use of a power, on average. */
function powerWorth(power: Power, card: Card, o: Outlook): number {
  const value =
    worth(power.gain ?? {}) -
    0.9 * worth(power.pay ?? {}) +
    1.15 * (power.gainOne ?? 0) -
    0.8 * (power.payOne ?? 0) +
    0.9 * (power.draw ?? 0) +
    (o.rounds >= 0.6 ? 0.85 : 0) * worth(power.stow ?? {}) +
    (power.lamps ?? 0) * o.point +
    (power.storm ?? 0) * 0.4 * o.rivals +
    (power.wake ? 1.3 : 0);
  // Something to do with leftovers, however little it gains.
  if (power.tires === false) return 0.5;
  return Math.max(card.group === 'lantern' ? 0.1 : 0, value);
}

function passiveWorth(x: Passive, p: Player, o: Outlook): number {
  switch (x.type) {
    case 'ward':
      return 0.25 * o.rounds;
    case 'onScrap':
      return 0.7 * Math.min(o.rounds + 1, p.hand.length + o.rounds);
    case 'onPlay':
      return worth(x.gain) * (0.5 + p.hand.filter((id) => fits(cardOf(id), x.what)).length * 0.7);
    case 'less': {
      const waiting = p.hand.filter((id) => fits(cardOf(id), x.what)).length;
      const open = x.what === 'landmark' || x.what === 'figurehead' ? 1.3 : waiting * 0.8;
      return worth(x.off) * Math.min(open + 0.15 * o.rounds, o.rounds + 1);
    }
  }
}

/** What a card on the table is worth from here on, points included. */
function cardWorth(s: GameState, p: Player, id: string, o: Outlook, ready: boolean): number {
  const card = cardOf(id);
  const { pointsPer, points = 0, harvest = [], powers = [], passives = [] } = card;
  const counted = pointsPer
    ? p.table.filter((other) => fits(cardOf(other), pointsPer.what)).length * pointsPer.points
    : 0;
  let value = (points + counted + (s.lamps[id] ?? 0)) * o.point;
  if (pointsPer) value += 0.6 * o.point * Math.min(1.5, o.rounds);
  for (const { gain, per } of harvest) value += worth(gain) * (per ? 1.3 : 1) * o.rounds;
  const best = Math.max(0, ...powers.map((x) => powerWorth(x, card, o)));
  value += best * 0.75 * (o.rounds + (ready ? 1 : 0));
  for (const x of passives) value += passiveWorth(x, p, o);
  return value;
}

/** A lantern works for one round only. */
function lanternWorth(p: Player, id: string, o: Outlook): number {
  const { points = 0, powers = [], passives = [] } = cardOf(id);
  const next: Outlook = { ...o, rounds: Math.min(1, o.rounds) };
  const best = Math.max(0, ...powers.map((x) => powerWorth(x, cardOf(id), next)));
  return (
    points * (o.rounds <= 1.3 ? o.point : 1) +
    best * next.rounds +
    passives.reduce((n, x) => n + passiveWorth(x, p, next), 0)
  );
}

export function evaluate(s: GameState, seat: number): number {
  const p = s.players[seat];
  if (!p) return 0;
  const o = outlook(s, s.phase === 'play' ? Math.max(1, stormTargets(s, seat).length) : 1);
  const live = o.rounds > 0 ? 1 : 0.1;

  let value = 0;
  for (const id of inPlay(p)) {
    if (id !== p.lantern) value += cardWorth(s, p, id, o, !p.retired && !s.tired.includes(id));
  }
  if (p.lantern) {
    value += p.retired ? lanternWorth(p, p.lantern, o) : s.tired.includes(p.lantern) ? 0 : 1;
  }

  if (o.rounds > 0) for (const id of inPlay(p)) value += 0.85 * worth(s.stowed[id] ?? {});
  if (s.nextLead === seat) value += o.rounds === 0 ? FIRST_AWAY * o.point : 0.6;

  for (const e of COMMON) value += live * 5.2 * (1 - 0.82 ** p.purse[e]);
  value += live * PEARL * p.purse.pearl;
  value += live * 0.9 * p.hand.length;

  // What is within reach. Close goals pull harder than distant ones.
  const goals = [...p.hand, ...s.shore.filter((id) => (cardOf(id).depth ?? 0) <= s.round + 1), ...s.figureheads];
  const pull = goals
    .map((id) => {
      const cost = costFor(p, cardOf(id));
      const price = worth(cost);
      const profit = cardWorth(s, p, id, o, true) - 0.85 * price;
      if (profit <= 0) return 0;
      if (payment(p.purse, cost)) return 0.6 * profit;
      const missing =
        COMMON.reduce((n, e) => n + Math.max(0, amount(cost, e) - p.purse[e]), 0) +
        PEARL * Math.max(0, amount(cost, 'pearl') - p.purse.pearl);
      return 0.55 * profit * Math.max(0, 1 - missing / price) ** 2;
    })
    .sort((a, b) => b - a);
  value += (pull[0] ?? 0) + 0.5 * (pull[1] ?? 0) + 0.25 * (pull[2] ?? 0);

  for (const [i, rival] of s.players.entries()) {
    if (i !== seat) value -= 0.12 * (worth(rival.purse) + o.point * pointsOf(s, i));
  }
  return value;
}

/** How well a wrecker and these curios would go together. */
export function openingWorth(s: GameState, p: Player, wrecker: string, keep: readonly string[]): number {
  const o: Outlook = { rounds: 5, point: 3, rivals: s.players.length - 1 };
  const opened: Player = { ...p, wrecker, hand: [...keep], table: [] };
  return (
    cardWorth(s, opened, wrecker, o, true) +
    keep.reduce((n, id) => {
      const price = worth(costFor(opened, cardOf(id)));
      // What costs much comes late, and works for fewer rounds.
      return n + cardWorth(s, opened, id, { ...o, rounds: Math.max(2, 6 - 0.5 * price) }, true) - price;
    }, 0)
  );
}
