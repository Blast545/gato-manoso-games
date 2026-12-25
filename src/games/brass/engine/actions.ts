// The rules. `getLegalActions` is the only authority on what may be done, and
// `applyAction` the only way a position changes; it never touches its input.
// docs/brass/ASSUMPTIONS.md has the rulings.

import {
  BREWERY_BEER,
  CARD_INDUSTRIES,
  HAND_SIZE,
  INCOME_MAX,
  INDUSTRIES,
  INDUSTRY_NAMES,
  LINKS_EACH,
  MERCHANT_TOWNS,
  ROUNDS,
  SELLABLE,
  buyPrice,
  buys,
  incomeLevel,
  isIndustryCard,
  isWild,
  sellPrice,
  tileSpec,
  topSpace,
} from './data';
import type { CardId, Cube, Industry } from './data';
import { PLACE_NAMES, ROUTES, SPACES_AT, isFarm } from './map';
import type { Place, Space } from './map';
import {
  beerAvailable,
  beerSources,
  coalCost,
  coalSources,
  eraPoints,
  hasNothing,
  ironCost,
  ironSources,
  must,
  networkOf,
  reach,
  reachesMarket,
  routeOf,
  spaceOf,
} from './queries';
import { shuffled } from 'gato-manoso-template/rng';
import type { Action, FollowUp, GameState, Player, Step, Tile } from './types';

export const CANAL_COST = 3;
export const RAIL_COST = 5;
/** A second railway in the same action: £15 for the pair. */
export const SECOND_RAIL_COST = 10;
export const LOAN = 30;
const LOAN_LEVELS = 3;
const LOWEST_INCOME = -10;

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    order: [...s.order],
    steps: [...s.steps],
    players: s.players.map((p) => ({
      ...p,
      hand: [...p.hand],
      mat: Object.fromEntries(INDUSTRIES.map((i) => [i, [...p.mat[i]]])) as Player['mat'],
    })),
    incomeQueue: [...s.incomeQueue],
    deck: [...s.deck],
    discard: [...s.discard],
    buried: [...s.buried],
    tiles: Object.fromEntries(Object.entries(s.tiles).map(([id, t]) => [id, { ...t }])),
    links: { ...s.links },
    merchants: s.merchants.map((m) => ({ ...m })),
    market: { ...s.market },
    scores: { ...s.scores },
    log: [...s.log],
  };
}

const player = (s: GameState, i: number): Player => must(s.players[i], 'player');

const without = (tiles: GameState['tiles'], id: string): GameState['tiles'] =>
  Object.fromEntries(Object.entries(tiles).filter(([other]) => other !== id));

// ------------------------------------------------------------------ legality

export interface BuildOption {
  space: string;
  industry: Industry;
  /** Everything it costs right now, cubes from the market included. */
  cost: number;
}

/** What a player could build if the card allowed it, by place and industry. */
export function buildOptions(s: GameState, p: number): BuildOption[] {
  const me = player(s, p);
  const options: BuildOption[] = [];
  const cubesLeft = (cube: Cube): boolean =>
    s.market[cube] > 0 || Object.values(s.tiles).some((t) => t.industry === cube && t.stock > 0);

  for (const [place, spaces] of SPACES_AT) {
    if (spaces.length === 0) continue;
    const mine = spaces.filter((x) => s.tiles[x.id]?.owner === p);
    for (const industry of INDUSTRIES) {
      const level = me.mat[industry][0];
      if (level === undefined) continue;
      const spec = tileSpec(industry, level);
      if (spec.only !== null && spec.only !== s.era) continue;
      const fitting = spaces.filter((x) => x.accepts.includes(industry));
      if (fitting.length === 0) continue;

      const mayAdd = (replacing: Space | null): boolean =>
        s.era === 'rail' || mine.every((x) => x.id === replacing?.id);
      const empty = fitting.filter((x) => !s.tiles[x.id]);
      const dedicated = empty.filter((x) => x.accepts.length === 1);
      const targets = mayAdd(null) ? (dedicated.length > 0 ? dedicated : empty) : [];
      const replace = fitting.filter((x) => {
        const old = s.tiles[x.id];
        if (!old || old.industry !== industry || old.level >= level || !mayAdd(x)) return false;
        if (old.owner === p) return true;
        return (industry === 'coal' || industry === 'iron') && !cubesLeft(industry);
      });
      if (targets.length + replace.length === 0) continue;

      for (const x of [...targets, ...replace]) {
        // A replaced mine's own coal is gone before the new tile is paid for.
        const board = s.tiles[x.id] ? { ...s, tiles: without(s.tiles, x.id) } : s;
        const coal = coalCost(board, [place], spec.coal);
        if (coal === null) continue;
        const cost = spec.cost + coal + ironCost(board, spec.iron);
        if (cost <= me.money) options.push({ space: x.id, industry, cost });
      }
    }
  }
  return options;
}

/** Whether a card lets this player build this industry on this space. */
function cardAllows(
  card: CardId,
  option: BuildOption,
  inNetwork: (place: Place) => boolean,
): boolean {
  const { place } = spaceOf(option.space);
  if (card === 'wildTown') return !isFarm(place);
  if (card === 'wildIndustry') return inNetwork(place);
  if (isIndustryCard(card)) {
    return CARD_INDUSTRIES[card].includes(option.industry) && inNetwork(place);
  }
  return card === place;
}

export interface LinkOption {
  route: string;
  cost: number;
}

export function linkOptions(s: GameState, p: number, second = false): LinkOption[] {
  const me = player(s, p);
  if (me.links === 0) return [];
  const network = networkOf(s, p);
  const anywhere = hasNothing(s, p);
  const base = s.era === 'canal' ? CANAL_COST : second ? SECOND_RAIL_COST : RAIL_COST;
  if (me.money < base) return [];
  const options: LinkOption[] = [];
  for (const route of ROUTES) {
    if (s.links[route.id] !== undefined || !route.eras.includes(s.era)) continue;
    if (!anywhere && !route.ends.some((e) => network.has(e))) continue;
    let cost = base;
    if (s.era === 'rail') {
      const after = { ...s, links: { ...s.links, [route.id]: p } };
      const coal = coalCost(after, route.ends, 1);
      if (coal === null) continue;
      cost += coal;
      if (second && beerAvailable(after, p, route.ends, null) === 0) continue;
    }
    if (cost <= me.money) options.push({ route: route.id, cost });
  }
  return options;
}

export interface SaleOption {
  space: string;
  merchant: number;
}

export function saleOptions(s: GameState, p: number): SaleOption[] {
  const options: SaleOption[] = [];
  for (const [id, tile] of Object.entries(s.tiles)) {
    if (tile.owner !== p || tile.flipped || !SELLABLE.includes(tile.industry)) continue;
    const { place } = spaceOf(id);
    const joined = reach(s, [place]);
    s.merchants.forEach((m, merchant) => {
      if (!buys(m.demand, tile.industry) || !joined.has(m.town)) return;
      const { beer } = tileSpec(tile.industry, tile.level);
      if (beerAvailable(s, p, [place], merchant) >= beer) options.push({ space: id, merchant });
    });
  }
  return options;
}

/** Industries whose lowest tile can be removed by developing. */
export function developable(s: GameState, p: number): Industry[] {
  const { mat } = player(s, p);
  return INDUSTRIES.filter((i) => {
    const level = mat[i][0];
    return level !== undefined && !tileSpec(i, level).fixed;
  });
}

export function canLoan(s: GameState, p: number): boolean {
  return incomeLevel(player(s, p).income) - LOAN_LEVELS >= LOWEST_INCOME;
}

function scoutActions(hand: readonly CardId[]): Action[] {
  if (hand.length < 3 || hand.some(isWild)) return [];
  const sorted = [...hand].sort();
  const sets = new Map<string, Action>();
  for (const [a, card] of sorted.entries()) {
    for (const [b, card2] of sorted.entries()) {
      if (b <= a) continue;
      for (const card3 of sorted.slice(b + 1)) {
        sets.set(`${card} ${card2} ${card3}`, { type: 'scout', card, card2, card3 });
      }
    }
  }
  return [...sets.values()];
}

function moreActions(s: GameState): Action[] {
  const p = s.chooser;
  switch (s.followUp) {
    case 'network':
      return linkOptions(s, p, true).map(({ route }) => ({ type: 'moreNetwork', route }));
    case 'develop':
      return player(s, p).money >= ironCost(s, 1)
        ? developable(s, p).map((industry) => ({ type: 'moreDevelop', industry }))
        : [];
    case 'sell':
      return saleOptions(s, p).map((o) => ({ type: 'moreSell', ...o }));
    case null:
      return [];
  }
}

function stepActions(s: GameState, step: Step): Action[] {
  switch (step.kind) {
    case 'coal':
      return coalSources(s, step.at).map((from) => ({ type: 'take', from }));
    case 'iron':
      return ironSources(s).map((from) => ({ type: 'take', from }));
    case 'beer':
      return beerSources(s, s.chooser, step.at, step.merchant).map((from) => ({
        type: 'take',
        from,
      }));
    case 'gift': {
      const gifts = developable(s, s.chooser);
      return gifts.length === 0
        ? []
        : [...gifts, null].map((industry) => ({ type: 'gift', industry }));
    }
    case 'ship':
    case 'flip':
      return [];
  }
}

export function getLegalActions(s: GameState): Action[] {
  const p = s.chooser;
  switch (s.phase) {
    case 'over':
      return [];
    case 'endTurn':
      return [{ type: 'endTurn' }];
    case 'settle':
      return s.steps[0] ? stepActions(s, s.steps[0]) : [];
    case 'more':
      return [...moreActions(s), { type: 'enough' }];
    case 'shortfall':
      return Object.entries(s.tiles)
        .filter(([, t]) => t.owner === p)
        .map(([space]) => ({ type: 'liquidate', space }));
    case 'action':
      break;
  }

  const me = player(s, p);
  const cards = [...new Set(me.hand)];
  const actions: Action[] = [];

  const network = networkOf(s, p);
  const anywhere = hasNothing(s, p);
  const inNetwork = (place: Place): boolean => anywhere || network.has(place);
  const builds = buildOptions(s, p);
  for (const card of cards) {
    for (const option of builds) {
      if (cardAllows(card, option, inNetwork)) {
        actions.push({ type: 'build', card, space: option.space, industry: option.industry });
      }
    }
  }

  const links = linkOptions(s, p);
  const sales = saleOptions(s, p);
  const develop = me.money >= ironCost(s, 1) ? developable(s, p) : [];
  const loan = canLoan(s, p);
  for (const card of cards) {
    for (const { route } of links) actions.push({ type: 'network', card, route });
    for (const industry of develop) actions.push({ type: 'develop', card, industry });
    for (const sale of sales) actions.push({ type: 'sell', card, ...sale });
    if (loan) actions.push({ type: 'loan', card });
    actions.push({ type: 'pass', card });
  }
  return [...actions, ...scoutActions(me.hand)];
}

/** Same action, whatever the order of its fields. */
export function actionKey(action: Action): string {
  return JSON.stringify(Object.entries(action).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function isLegal(s: GameState, action: Action): boolean {
  const key = actionKey(action);
  return getLegalActions(s).some((a) => actionKey(a) === key);
}

// ------------------------------------------------------------------- effects

function say(s: GameState, who: number | null, text: string): void {
  s.log.push({ player: who, text });
}

function pay(s: GameState, amount: number): void {
  const me = player(s, s.chooser);
  if (amount > me.money) throw new Error(`cannot pay £${amount} with £${me.money}`);
  me.money -= amount;
  me.spent += amount;
}

function discardCard(s: GameState, card: CardId): void {
  const { hand } = player(s, s.chooser);
  const i = hand.indexOf(card);
  if (i < 0) throw new Error(`no ${card} card in hand`);
  hand.splice(i, 1);
  // Wild cards go back to their own pile, not into the deck.
  if (!isWild(card)) s.discard.push(card);
}

function advanceIncome(s: GameState, p: number, steps: number): void {
  const who = player(s, p);
  who.income = Math.min(INCOME_MAX, who.income + steps);
}

function flip(s: GameState, id: string): void {
  const tile = must(s.tiles[id], 'tile');
  tile.flipped = true;
  const { income } = tileSpec(tile.industry, tile.level);
  advanceIncome(s, tile.owner, income);
  say(
    s,
    tile.owner,
    `turned over the ${name(tile)} in ${PLACE_NAMES[spaceOf(id).place]} (+${income} income steps)`,
  );
}

const name = (t: { industry: Industry; level: number }): string =>
  `level ${t.level} ${INDUSTRY_NAMES[t.industry].toLowerCase()}`;

function takeFrom(s: GameState, id: string): void {
  const tile = must(s.tiles[id], 'tile');
  if (tile.stock < 1) throw new Error(`nothing left at ${id}`);
  tile.stock -= 1;
  if (tile.stock === 0) flip(s, id);
}

/** Sell a new mine's or works' cubes while the market has room for them. */
function ship(s: GameState, id: string): void {
  const tile = must(s.tiles[id], 'tile');
  const cube = tile.industry as Cube;
  if (cube === 'coal' && !reachesMarket(s, [spaceOf(id).place])) return;
  let earned = 0;
  let sold = 0;
  while (tile.stock > 0) {
    const price = sellPrice(cube, s.market[cube]);
    if (price === null) break;
    earned += price;
    sold += 1;
    s.market[cube] += 1;
    tile.stock -= 1;
  }
  if (sold === 0) return;
  player(s, tile.owner).money += earned;
  say(s, tile.owner, `sold ${sold} ${cube} to the market for £${earned}`);
  if (tile.stock === 0) flip(s, id);
}

function grantBonus(s: GameState, merchant: number): void {
  const { town } = must(s.merchants[merchant], 'merchant');
  const me = player(s, s.chooser);
  const at = PLACE_NAMES[town];
  switch (MERCHANT_TOWNS[town].bonus) {
    case 'vp3':
      me.vp += 3;
      return say(s, s.chooser, `received 3 points in ${at}`);
    case 'vp4':
      me.vp += 4;
      return say(s, s.chooser, `received 4 points in ${at}`);
    case 'money5':
      me.money += 5;
      return say(s, s.chooser, `received £5 in ${at}`);
    case 'income2':
      advanceIncome(s, s.chooser, 2);
      return say(s, s.chooser, `received 2 income steps in ${at}`);
    case 'develop':
      s.steps.unshift({ kind: 'gift' });
      return;
  }
}

function removeFromMat(s: GameState, industry: Industry): number {
  return must(player(s, s.chooser).mat[industry].shift(), `${industry} tile`);
}

/** Carry out steps until one needs a choice, then see what comes next. */
function settle(s: GameState): void {
  for (;;) {
    const step = s.steps[0];
    if (!step) break;
    if (step.kind === 'ship' || step.kind === 'flip') {
      s.steps.shift();
      if (step.kind === 'ship') ship(s, step.space);
      else flip(s, step.space);
      continue;
    }
    const choices = stepActions(s, step);
    if (choices.length > 1) {
      s.phase = 'settle';
      return;
    }
    const only = choices[0];
    if (only?.type === 'take') {
      resolveTake(s, only.from);
      continue;
    }
    s.steps.shift();
    if (step.kind === 'coal' || step.kind === 'iron') {
      pay(s, buyPrice(step.kind, s.market[step.kind]));
      s.market[step.kind] = Math.max(0, s.market[step.kind] - 1);
    } else if (step.kind === 'beer') {
      throw new Error('no beer to be had');
    }
  }
  if (s.followUp && moreActions(s).length > 0) {
    s.phase = 'more';
    return;
  }
  finishAction(s);
}

function finishAction(s: GameState): void {
  s.followUp = null;
  s.actionsLeft -= 1;
  s.phase = s.actionsLeft > 0 ? 'action' : 'endTurn';
}

function resolveTake(s: GameState, from: string): void {
  const step = must(s.steps.shift(), 'step');
  if (from === 'merchant') {
    if (step.kind !== 'beer' || step.merchant === null) throw new Error('no merchant here');
    must(s.merchants[step.merchant], 'merchant').beer = false;
    grantBonus(s, step.merchant);
  } else {
    const owner = must(s.tiles[from], 'tile').owner;
    if (step.kind === 'beer' && owner !== s.chooser) {
      say(s, s.chooser, `used beer from ${PLACE_NAMES[spaceOf(from).place]}`);
    }
    takeFrom(s, from);
  }
}

const repeat = (step: Step, times: number): Step[] => Array.from({ length: times }, () => step);

function startBuild(s: GameState, id: string, industry: Industry): void {
  const { place } = spaceOf(id);
  const level = removeFromMat(s, industry);
  const spec = tileSpec(industry, level);
  const old = s.tiles[id];
  const tile: Tile = {
    owner: s.chooser,
    industry,
    level,
    flipped: false,
    stock: industry === 'brewery' ? BREWERY_BEER[s.era] : spec.stock,
  };
  s.tiles[id] = tile;
  pay(s, spec.cost);
  const over = old ? `, replacing a ${name(old)}` : '';
  say(s, s.chooser, `built a ${name(tile)} in ${PLACE_NAMES[place]}${over}`);
  s.steps = [
    ...repeat({ kind: 'coal', at: [place] }, spec.coal),
    ...repeat({ kind: 'iron', at: [place] }, spec.iron),
  ];
  if (industry === 'coal' || industry === 'iron') s.steps.push({ kind: 'ship', space: id });
}

function startLink(s: GameState, id: string, second: boolean): void {
  const route = routeOf(id);
  const me = player(s, s.chooser);
  s.links[id] = s.chooser;
  me.links -= 1;
  const canal = s.era === 'canal';
  pay(s, canal ? CANAL_COST : second ? SECOND_RAIL_COST : RAIL_COST);
  const towns = route.ends.filter((e) => !isFarm(e) || route.ends.length === 2);
  say(
    s,
    s.chooser,
    `${canal ? 'dug a canal' : 'laid a railway'} between ${towns.map((e) => PLACE_NAMES[e]).join(' and ')}`,
  );
  const at = [...route.ends];
  if (!canal) s.steps.push({ kind: 'coal', at });
  if (second) s.steps.push({ kind: 'beer', at, merchant: null });
  s.followUp = canal || second ? null : 'network';
}

function startDevelop(s: GameState, industry: Industry, followUp: FollowUp | null): void {
  const level = removeFromMat(s, industry);
  say(s, s.chooser, `developed past a ${name({ industry, level })}`);
  s.steps.push({ kind: 'iron', at: [] });
  s.followUp = followUp;
}

function startSale(s: GameState, id: string, merchant: number): void {
  const tile = must(s.tiles[id], 'tile');
  const { place } = spaceOf(id);
  const { town } = must(s.merchants[merchant], 'merchant');
  const { beer } = tileSpec(tile.industry, tile.level);
  say(s, s.chooser, `sold from ${PLACE_NAMES[place]} to ${PLACE_NAMES[town]}`);
  s.steps = [...repeat({ kind: 'beer', at: [place], merchant }, beer), { kind: 'flip', space: id }];
  s.followUp = 'sell';
}

export function applyAction(before: GameState, action: Action): GameState {
  if (!isLegal(before, action)) throw new Error(`illegal action ${JSON.stringify(action)}`);
  return applyLegal(before, action);
}

/** For callers that took the action from `getLegalActions` themselves. */
export function applyLegal(before: GameState, action: Action): GameState {
  const s = cloneState(before);
  const me = player(s, s.chooser);
  switch (action.type) {
    case 'build':
      discardCard(s, action.card);
      startBuild(s, action.space, action.industry);
      settle(s);
      break;
    case 'network':
      discardCard(s, action.card);
      startLink(s, action.route, false);
      settle(s);
      break;
    case 'develop':
      discardCard(s, action.card);
      startDevelop(s, action.industry, 'develop');
      settle(s);
      break;
    case 'sell':
      discardCard(s, action.card);
      startSale(s, action.space, action.merchant);
      settle(s);
      break;
    case 'loan':
      discardCard(s, action.card);
      me.money += LOAN;
      me.income = topSpace(incomeLevel(me.income) - LOAN_LEVELS);
      say(s, s.chooser, `took a loan of £${LOAN}`);
      finishAction(s);
      break;
    case 'scout':
      for (const card of [action.card, action.card2, action.card3]) discardCard(s, card);
      me.hand.push('wildTown', 'wildIndustry');
      say(s, s.chooser, 'scouted for two wild cards');
      finishAction(s);
      break;
    case 'pass':
      discardCard(s, action.card);
      say(s, s.chooser, 'passed');
      finishAction(s);
      break;
    case 'moreNetwork':
      startLink(s, action.route, true);
      settle(s);
      break;
    case 'moreDevelop':
      startDevelop(s, action.industry, null);
      settle(s);
      break;
    case 'moreSell':
      startSale(s, action.space, action.merchant);
      settle(s);
      break;
    case 'enough':
      finishAction(s);
      break;
    case 'take':
      resolveTake(s, action.from);
      settle(s);
      break;
    case 'gift':
      s.steps.shift();
      if (action.industry) {
        const level = removeFromMat(s, action.industry);
        say(s, s.chooser, `developed past a ${name({ industry: action.industry, level })} for free`);
      }
      settle(s);
      break;
    case 'liquidate': {
      const tile = must(s.tiles[action.space], 'tile');
      const worth = Math.floor(tileSpec(tile.industry, tile.level).cost / 2);
      me.money += worth;
      s.tiles = without(s.tiles, action.space);
      const where = PLACE_NAMES[spaceOf(action.space).place];
      say(s, s.chooser, `gave up the ${name(tile)} in ${where} for £${worth}`);
      settleIncome(s);
      break;
    }
    case 'endTurn':
      endTurn(s);
      break;
  }
  return s;
}

// ------------------------------------------------------ turns, rounds and eras

function beginTurn(s: GameState): void {
  s.turn += 1;
  s.phase = 'action';
  s.chooser = must(s.order[s.orderIndex], 'player');
  s.actionsLeft = 2;
  if (s.era === 'canal' && s.round === 1) s.actionsLeft = 1;
}

function endTurn(s: GameState): void {
  const { hand } = player(s, s.chooser);
  while (hand.length < HAND_SIZE && s.deck.length > 0) hand.push(must(s.deck.shift(), 'card'));
  s.orderIndex += 1;
  if (s.orderIndex < s.order.length) return beginTurn(s);

  // Whoever spent least goes first next round; ties keep their order.
  s.order.sort((a, b) => player(s, a).spent - player(s, b).spent);
  for (const p of s.players) p.spent = 0;
  // No income after the last round of the game.
  s.incomeQueue = s.era === 'rail' && lastRound(s) ? [] : [...s.order];
  settleIncome(s);
}

const lastRound = (s: GameState): boolean => s.round >= must(ROUNDS[s.players.length], 'rounds');

function settleIncome(s: GameState): void {
  for (;;) {
    const p = s.incomeQueue[0];
    if (p === undefined) break;
    const who = player(s, p);
    const income = incomeLevel(who.income);
    if (who.money + income < 0) {
      if (Object.values(s.tiles).some((t) => t.owner === p)) {
        if (s.phase !== 'shortfall' || s.chooser !== p) s.turn += 1;
        s.phase = 'shortfall';
        s.chooser = p;
        return;
      }
      const lost = Math.min(who.vp, -(who.money + income));
      who.vp -= lost;
      who.money = 0;
      say(s, p, `could not pay £${-income} and lost ${lost} points`);
    } else {
      who.money += income;
    }
    s.incomeQueue.shift();
  }
  if (lastRound(s)) return endEra(s);
  s.round += 1;
  s.orderIndex = 0;
  beginTurn(s);
}

function endEra(s: GameState): void {
  const points = eraPoints(s);
  s.scores[s.era] = points;
  points.forEach((line, p) => {
    player(s, p).vp += line.links + line.tiles;
    say(s, p, `scored ${line.links} for links and ${line.tiles} for industries`);
  });
  if (s.era === 'rail') {
    s.turn += 1;
    s.phase = 'over';
    say(s, null, 'The game is over');
    return;
  }

  s.links = {};
  s.tiles = Object.fromEntries(Object.entries(s.tiles).filter(([, t]) => t.level > 1));
  for (const m of s.merchants) m.beer = m.demand !== 'none';
  [s.deck, s.rng] = shuffled([...s.discard, ...s.buried], s.rng);
  s.discard = [];
  s.buried = [];
  for (const p of s.players) {
    p.links = LINKS_EACH;
    p.hand = s.deck.splice(0, HAND_SIZE);
  }
  s.era = 'rail';
  s.round = 1;
  s.orderIndex = 0;
  say(s, null, 'The Rail Era begins');
  beginTurn(s);
}

