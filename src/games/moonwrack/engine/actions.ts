// The rules. applyAction is the only way a position changes, and
// getLegalActions is the only judge of what is allowed.

import { COMMON, ESSENCES, GOAL, LAST_ROUND, OPENING_HAND, PACKET_SIZE, PACK_SIZE, cardOf } from './data';
import type { Bundle, Card, Common, Power } from './data';
import {
  amount, costFor, fits, harvestOf, inPlay, isUncovered, passivesOf, payment, pointsOf, sheltersOf,
  sizeOf, stormLoss, stormTargets, wakeable,
} from './queries';
import { shuffled } from 'gato-manoso-template/rng';
import type { Action, GameState, Player } from './types';
import { inWords } from './words';

export function cloneState(s: GameState): GameState {
  // Online games from before there was a draft lack its fields.
  const { stowed = {}, storm = null }: Partial<GameState> = s;
  return {
    ...s,
    players: s.players.map(({ packet = [], ...p }: Omit<Player, 'packet'> & { packet?: string[] }) => ({
      ...p,
      packet: [...packet],
      offers: [...p.offers],
      hand: [...p.hand],
      satchel: [...p.satchel],
      scrap: [...p.scrap],
      table: [...p.table],
      purse: { ...p.purse },
    })),
    shore: [...s.shore],
    figureheads: [...s.figureheads],
    figureheadDeck: [...s.figureheadDeck],
    jetty: [...s.jetty],
    unused: [...s.unused],
    unusedWreckers: [...s.unusedWreckers],
    tired: [...s.tired],
    lamps: { ...s.lamps },
    stowed: { ...stowed },
    storm: storm && { ...storm, waiting: [...storm.waiting] },
    log: [...s.log],
  };
}

function playerAt(s: GameState, i: number): Player {
  const p = s.players[i];
  if (!p) throw new Error(`no player ${i}`);
  return p;
}

// ---------- what is allowed ----------

/** Whether using this could change anything: no drawing from nothing, no storm with nobody out. */
function doesSomething(s: GameState, p: Player, power: Power): boolean {
  if (power.gain || power.gainOne || power.lamps || power.stow || power.wake) return true;
  if (power.draw) return p.satchel.length + p.scrap.length > 0;
  return stormTargets(s, s.chooser).length > 0;
}

function waysToUse(s: GameState, p: Player, id: string, power: Power, index: number): Action[] {
  if (power.tires !== false && s.tired.includes(id)) return [];
  if (power.pay && !payment(p.purse, power.pay)) return [];
  if (!doesSomething(s, p, power)) return [];
  // Pearls stand in for a named essence, not for "one of your choice" [M4].
  const pays: (Common | undefined)[] =
    power.payOne === undefined ? [undefined] : COMMON.filter((e) => p.purse[e] >= (power.payOne ?? 0));
  const takes: (Common | undefined)[] = power.gainOne === undefined ? [undefined] : [...COMMON];
  const wakes: (string | undefined)[] = power.wake ? wakeable(s, p, id, power) : [undefined];
  return pays.flatMap((pay) =>
    takes.flatMap((take) =>
      wakes.map((wake) => ({
        type: 'use' as const,
        card: id,
        power: index,
        ...(pay && { pay }),
        ...(take && { take }),
        ...(wake && { wake }),
      })),
    ),
  );
}

/** Any two common essences, or a pearl. */
const SCRAPS: readonly Extract<Action, { type: 'scrap' }>['into'][] = [
  ...COMMON.flatMap((a, i) => COMMON.slice(i).map((b): [Common, Common] => [a, b])),
  'pearl',
];

export function getLegalActions(s: GameState): Action[] {
  if (s.phase === 'over') return [];
  const p = playerAt(s, s.chooser);
  if (s.phase === 'draft') return p.packet.map((card) => ({ type: 'pick', card }));
  if (s.phase === 'pack') return p.offers.map((wrecker) => ({ type: 'pack', wrecker }));
  if (s.phase === 'lantern') return s.jetty.map((lantern) => ({ type: 'lantern', lantern }));
  if (s.storm) {
    return [
      { type: 'brace' },
      ...sheltersOf(s, p).map((card): Action => ({ type: 'shelter', card })),
      ...p.hand.map((card): Action => ({ type: 'overboard', card })),
    ];
  }

  const affordable = (id: string): boolean => payment(p.purse, costFor(p, cardOf(id))) !== null;
  return [
    ...p.hand.filter(affordable).map((card): Action => ({ type: 'play', card })),
    ...[...s.shore.filter((id) => isUncovered(s, id)), ...s.figureheads]
      .filter(affordable)
      .map((card): Action => ({ type: 'claim', card })),
    ...inPlay(p).flatMap((id) =>
      (cardOf(id).powers ?? []).flatMap((power, i) => waysToUse(s, p, id, power, i)),
    ),
    ...p.hand.flatMap((card) => SCRAPS.map((into): Action => ({ type: 'scrap', card, into }))),
    ...s.jetty.map((lantern): Action => ({ type: 'retire', lantern })),
  ];
}

// ---------- what happens ----------

function gain(p: Player, bundle: Bundle): void {
  for (const e of ESSENCES) p.purse[e] += amount(bundle, e);
}

function lose(p: Player, bundle: Bundle): void {
  for (const e of ESSENCES) {
    p.purse[e] -= amount(bundle, e);
    if (p.purse[e] < 0) throw new Error(`cannot pay ${amount(bundle, e)} ${e}`);
  }
}

function pay(p: Player, cost: Bundle): Bundle {
  const paid = payment(p.purse, cost);
  if (!paid) throw new Error(`cannot pay ${inWords(cost)}`);
  lose(p, paid);
  return paid;
}

const plus = (a: Bundle, b: Bundle): Bundle => {
  const sum: Bundle = { ...a };
  for (const e of ESSENCES) if (amount(b, e) > 0) sum[e] = amount(a, e) + amount(b, e);
  return sum;
};

/** Returns how many cards there were to draw. */
function draw(s: GameState, p: Player, count: number): number {
  let drawn = 0;
  while (drawn < count) {
    if (p.satchel.length === 0) {
      if (p.scrap.length === 0) break;
      [p.satchel, s.rng] = shuffled(p.scrap, s.rng);
      p.scrap = [];
    }
    const card = p.satchel.pop();
    if (card === undefined) break;
    p.hand.push(card);
    drawn++;
  }
  return drawn;
}

function take<T>(from: T[], item: T, what: string): void {
  const i = from.indexOf(item);
  if (i < 0) throw new Error(`${what} is not there: ${String(item)}`);
  from.splice(i, 1);
}

function startRound(s: GameState): void {
  s.round++;
  s.tired = [];
  s.lead = s.nextLead ?? s.lead;
  s.nextLead = null;
  s.chooser = s.lead;
  s.phase = 'play';
  s.log.push({ player: null, text: s.round === LAST_ROUND ? 'The last hour' : `Hour ${s.round}` });
  s.players.forEach((p, i) => {
    p.retired = false;
    const harvest = inPlay(p).reduce((sum, id) => plus(sum, s.stowed[id] ?? {}), harvestOf(p));
    gain(p, harvest);
    if (sizeOf(harvest) > 0) s.log.push({ player: i, text: `gathered ${inWords(harvest)}` });
  });
  s.stowed = {};
}

function endRound(s: GameState): void {
  const best = Math.max(...s.players.map((_, i) => pointsOf(s, i)));
  if (best < GOAL && s.round < LAST_ROUND) return startRound(s);
  s.phase = 'over';
  s.log.push({ player: null, text: 'The sea comes back' });
}

/** The next player who is still out, or the end of the round. */
function passTurn(s: GameState): void {
  const n = s.players.length;
  for (let step = 1; step <= n; step++) {
    const next = (s.chooser + step) % n;
    if (!playerAt(s, next).retired) {
      s.chooser = next;
      return;
    }
  }
  endRound(s);
}

/** After everyone kept a curio: packets go round, and once they run out new ones are dealt, or the draft ends. */
function passPackets(s: GameState): void {
  const { players } = s;
  const n = players.length;
  const packets = players.map((p) => p.packet);
  // To the left with the first packets, to the right with the second.
  const step = playerAt(s, 0).hand.length < PACKET_SIZE ? n - 1 : 1;
  players.forEach((p, i) => (p.packet = packets[(i + step) % n] ?? []));
  // The last curio of a packet is no choice.
  if (packets.every((packet) => packet.length > 1)) return;
  for (const p of players) {
    p.hand.push(...p.packet);
    p.packet = p.hand.length < PACK_SIZE ? s.unused.splice(0, PACKET_SIZE) : [];
  }
  if (playerAt(s, 0).packet.length === 0) s.phase = 'pack';
}

/** Take the storm to the next player who has a choice, then go on with the turns. */
function blow(s: GameState): void {
  const { storm } = s;
  if (!storm) return passTurn(s);
  for (;;) {
    const [victim] = storm.waiting;
    if (victim === undefined) break;
    const p = playerAt(s, victim);
    const loses = sizeOf(stormLoss(p.purse, storm.strength)) > 0;
    if (loses && p.hand.length + sheltersOf(s, p).length > 0) {
      s.chooser = victim;
      return;
    }
    if (loses) s.log.push({ player: victim, text: suffer(p, storm.strength) });
    storm.waiting.shift();
  }
  s.storm = null;
  s.chooser = storm.from;
  passTurn(s);
}

function suffer(p: Player, strength: number): string {
  const lost = stormLoss(p.purse, strength);
  lose(p, lost);
  return `lost ${inWords(lost)} to the storm`;
}

/** Put a card on the table, with what others give for that. */
function lay(p: Player, card: Card): Bundle {
  let bonus: Bundle = {};
  for (const passive of passivesOf(p)) {
    if (passive.type === 'onPlay' && fits(card, passive.what)) bonus = plus(bonus, passive.gain);
  }
  p.table.push(card.id);
  gain(p, bonus);
  return bonus;
}

const and = (bonus: Bundle): string => (sizeOf(bonus) > 0 ? ` and gained ${inWords(bonus)}` : '');

export function applyAction(before: GameState, action: Action): GameState {
  if (before.phase === 'over') throw new Error('the game is over');
  const s = cloneState(before);
  const seat = s.chooser;
  const p = playerAt(s, seat);
  const n = s.players.length;
  const say = (text: string): void => {
    s.log.push({ player: seat, text });
  };
  const expect = (...phases: GameState['phase'][]): void => {
    if (!phases.includes(s.phase)) throw new Error(`${action.type} is not possible now`);
  };

  const answers = ['brace', 'shelter', 'overboard'].includes(action.type);
  if (answers !== (s.storm !== null)) throw new Error(`${action.type} is not possible now`);

  switch (action.type) {
    case 'pick': {
      expect('draft');
      take(p.packet, action.card, 'curio');
      p.hand.push(action.card);
      s.chooser = (seat + 1) % n;
      if (s.chooser === s.lead) passPackets(s);
      return s;
    }
    case 'pack': {
      expect('pack');
      take(p.offers, action.wrecker, 'wrecker');
      s.unusedWreckers.push(...p.offers);
      p.offers = [];
      p.wrecker = action.wrecker;
      [p.satchel, s.rng] = shuffled(p.hand, s.rng);
      p.hand = [];
      draw(s, p, OPENING_HAND);
      say('packed a satchel');
      const next = (seat + 1) % n;
      if (next === s.lead) {
        s.players.forEach((q, i) => {
          if (q.wrecker) s.log.push({ player: i, text: `came as ${cardOf(q.wrecker).name}` });
        });
        s.phase = 'lantern';
        // The last to play chooses first.
        s.chooser = (s.lead + n - 1) % n;
      } else {
        s.chooser = next;
      }
      return s;
    }
    case 'lantern': {
      expect('lantern');
      take(s.jetty, action.lantern, 'lantern');
      p.lantern = action.lantern;
      say(`took the ${cardOf(action.lantern).name}`);
      if (seat === s.lead) startRound(s);
      else s.chooser = (seat + n - 1) % n;
      return s;
    }
    case 'play': {
      expect('play');
      const card = cardOf(action.card);
      take(p.hand, action.card, 'curio');
      const paid = pay(p, costFor(p, card));
      say(`played ${card.name} for ${inWords(paid)}${and(lay(p, card))}`);
      break;
    }
    case 'claim': {
      expect('play');
      const card = cardOf(action.card);
      if (card.group === 'landmark') {
        if (!isUncovered(s, card.id)) throw new Error('still under water');
        take(s.shore, card.id, 'landmark');
      } else {
        take(s.figureheads, card.id, 'figurehead');
        const next = s.figureheadDeck.pop();
        if (next !== undefined) s.figureheads.push(next);
      }
      const paid = pay(p, costFor(p, card));
      say(`claimed ${card.name} for ${inWords(paid)}${and(lay(p, card))}`);
      break;
    }
    case 'scrap': {
      expect('play');
      const card = cardOf(action.card);
      take(p.hand, card.id, 'curio');
      p.scrap.push(card.id);
      let got: Bundle = action.into === 'pearl' ? { pearl: 1 } : action.into.reduce<Bundle>((sum, e) => plus(sum, { [e]: 1 }), {});
      for (const passive of passivesOf(p)) if (passive.type === 'onScrap') got = plus(got, passive.gain);
      gain(p, got);
      say(`scrapped ${card.name} for ${inWords(got)}`);
      break;
    }
    case 'use': {
      expect('play');
      say(resolveUse(s, seat, p, action));
      break;
    }
    case 'brace':
      say(suffer(p, s.storm?.strength ?? 0));
      s.storm?.waiting.shift();
      break;
    case 'shelter':
      if (!sheltersOf(s, p).includes(action.card)) throw new Error('no shelter there');
      s.tired.push(action.card);
      say(`sat out the storm with ${cardOf(action.card).name}`);
      s.storm?.waiting.shift();
      break;
    case 'overboard':
      take(p.hand, action.card, 'curio');
      p.scrap.push(action.card);
      say(`threw ${cardOf(action.card).name} overboard to escape the storm`);
      s.storm?.waiting.shift();
      break;
    case 'retire': {
      expect('play');
      const old = p.lantern;
      take(s.jetty, action.lantern, 'lantern');
      if (old !== null) s.jetty.push(old);
      p.lantern = action.lantern;
      p.retired = true;
      s.nextLead ??= seat;
      draw(s, p, 1);
      say(`retired with the ${cardOf(action.lantern).name}`);
      break;
    }
  }
  blow(s);
  return s;
}

function resolveUse(
  s: GameState,
  seat: number,
  p: Player,
  action: Extract<Action, { type: 'use' }>,
): string {
  const { card: id } = action;
  const card = cardOf(id);
  const power = card.powers?.[action.power];
  if (!power || !inPlay(p).includes(id)) throw new Error(`${card.name} cannot do that`);
  if (power.tires !== false) {
    if (s.tired.includes(id)) throw new Error(`${card.name} is tired`);
    s.tired.push(id);
  }
  let paid: Bundle = power.pay ? pay(p, power.pay) : {};
  if (power.payOne !== undefined) {
    if (!action.pay) throw new Error('choose what to pay');
    const one: Bundle = { [action.pay]: power.payOne };
    lose(p, one);
    paid = plus(paid, one);
  }
  let got: Bundle = power.gain ?? {};
  if (power.gainOne !== undefined) {
    if (!action.take) throw new Error('choose what to gain');
    got = plus(got, { [action.take]: power.gainOne });
  }
  gain(p, got);

  const did: string[] = [];
  if (sizeOf(paid) > 0) did.push(`paid ${inWords(paid)}`);
  if (sizeOf(got) > 0) did.push(`gained ${inWords(got)}`);
  if (power.lamps) {
    s.lamps[id] = (s.lamps[id] ?? 0) + power.lamps;
    did.push(power.lamps === 1 ? 'lit a lamp' : `lit ${power.lamps} lamps`);
  }
  if (power.stow) {
    s.stowed[id] = plus(s.stowed[id] ?? {}, power.stow);
    did.push(`put ${inWords(power.stow)} on it for the next hour`);
  }
  if (power.draw) {
    const drawn = draw(s, p, power.draw);
    did.push(drawn === 1 ? 'drew a curio' : `drew ${drawn} curios`);
  }
  if (power.wake) {
    const { wake } = action;
    if (!wake || !wakeable(s, p, id, power).includes(wake)) throw new Error('nothing to wake');
    take(s.tired, wake, 'tired card');
    did.push(`woke ${cardOf(wake).name}`);
  }
  if (power.storm) {
    const n = s.players.length;
    const waiting = stormTargets(s, seat).sort((a, b) => ((a - seat + n) % n) - ((b - seat + n) % n));
    s.storm = { from: seat, strength: power.storm, waiting };
    did.push(`raised a storm of ${power.storm}`);
  }
  return `used ${card.name}: ${did.join(', ')}`;
}

