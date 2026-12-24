import { describe, expect, it } from 'vitest';
import { applyAction, buildOptions, getLegalActions, linkOptions, saleOptions } from '../engine/actions';
import { buyPrice, incomeLevel, sellPrice, topSpace } from '../engine/data';
import { ROUTES } from '../engine/map';
import { coalSources, eraPoints, networkOf, ranking } from '../engine/queries';
import { createInitialState, fullDeck } from '../engine/setup';
import { newTable, play, rewind } from '../engine/table';
import type { Action, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { advance, give, hand, position, tile } from './helpers';
import { configFor } from './selfplay';

const types = (s: GameState): Set<string> => new Set(getLegalActions(s).map((a) => a.type));
const can = (s: GameState, match: Partial<Record<string, unknown>>): boolean =>
  getLegalActions(s).some((a) =>
    Object.entries(match).every(([k, v]) => (a as unknown as Record<string, unknown>)[k] === v),
  );

describe('setup', () => {
  it.each([
    [2, 40, 5],
    [3, 54, 7],
    [4, 64, 9],
  ])('deals %i players in', (n, cards, merchants) => {
    expect(fullDeck(n)).toHaveLength(cards);
    const s = createInitialState(configFor(n, 3), 3);
    expect(s.merchants).toHaveLength(merchants);
    expect(s.merchants.every((m) => m.beer === (m.demand !== 'none'))).toBe(true);
    expect(s.players.every((p) => p.money === 17 && p.hand.length === 8)).toBe(true);
    expect(s.players.every((p) => Object.values(p.mat).flat().length === 45)).toBe(true);
    expect(s.actionsLeft).toBe(1);
    expect(s.market).toEqual({ coal: 13, iron: 8 });
  });
});

describe('markets and income track', () => {
  it('prices cubes from the cheap end', () => {
    expect([14, 13, 12, 1, 0].map((n) => buyPrice('coal', n))).toEqual([1, 1, 2, 7, 8]);
    expect([10, 8, 1, 0].map((n) => buyPrice('iron', n))).toEqual([1, 2, 5, 6]);
    expect([14, 13, 12, 0].map((n) => sellPrice('coal', n))).toEqual([null, 1, 1, 7]);
    expect([10, 8, 0].map((n) => sellPrice('iron', n))).toEqual([null, 1, 5]);
  });

  it('maps spaces to income and back', () => {
    expect([0, 10, 11, 12, 13, 30, 31, 33, 60, 61, 96, 97, 99].map(incomeLevel)).toEqual([
      -10, 0, 1, 1, 2, 10, 11, 11, 20, 21, 29, 30, 30,
    ]);
    for (let level = -10; level <= 30; level++) {
      expect(incomeLevel(topSpace(level))).toBe(level);
      if (level < 30) expect(incomeLevel(topSpace(level) + 1)).toBe(level + 1);
    }
  });
});

describe('building', () => {
  it('lets a town card build outside the network, an industry card only inside', () => {
    const s = position({ tiles: { 'dudley.1': tile(0, 'iron', 2, 4) } });
    give(s, 0, { ...hand('worcester', 'breweryCard', 'coalCard'), money: 50 });
    expect(can(s, { type: 'build', card: 'worcester', space: 'worcester.0' })).toBe(true);
    expect(can(s, { type: 'build', card: 'breweryCard' })).toBe(false);
    // One tile per town in the Canal Era, so not in Dudley either.
    expect(can(s, { type: 'build', card: 'coalCard' })).toBe(false);
    s.links['wolverhampton-dudley'] = 0;
    expect(can(s, { type: 'build', card: 'coalCard', space: 'wolverhampton.1' })).toBe(true);
  });

  it('lets a player with nothing on the board start anywhere', () => {
    const s = position();
    give(s, 0, hand('breweryCard'));
    expect(can(s, { type: 'build', space: 'northFarm.0' })).toBe(true);
    expect(linkOptions(s, 0)).toHaveLength(ROUTES.filter((r) => r.eras.includes('canal')).length);
  });

  it('keeps farm breweries from town cards, wild ones included', () => {
    const s = position({ links: { 'cannock-northFarm': 0 } });
    give(s, 0, hand('wildTown', 'cannock'));
    expect(can(s, { type: 'build', space: 'northFarm.0' })).toBe(false);
    give(s, 0, hand('wildIndustry'));
    expect(can(s, { type: 'build', space: 'northFarm.0' })).toBe(true);
  });

  it('uses a space for that industry alone before a shared one', () => {
    const s = position();
    give(s, 0, { ...hand('cannock'), money: 50 });
    const coal = (): string[] =>
      buildOptions(s, 0)
        .filter((o) => o.industry === 'coal' && o.space.startsWith('cannock'))
        .map((o) => o.space);
    expect(coal()).toEqual(['cannock.1']);
    s.tiles['cannock.1'] = tile(1, 'coal', 1, 2);
    expect(coal()).toEqual(['cannock.0']);
  });

  it('replaces own tiles with higher levels, others only when the cubes have run out', () => {
    const s = position({ tiles: { 'dudley.0': tile(1, 'coal', 1, 0, true) } });
    give(s, 0, { ...hand('dudley'), money: 50 });
    advance(s, 0, 'coal', 2);
    const over = (): boolean => buildOptions(s, 0).some((o) => o.space === 'dudley.0');
    expect(over()).toBe(false);
    s.market.coal = 0;
    expect(over()).toBe(true);
    s.tiles['cannock.1'] = tile(1, 'coal', 1, 2);
    expect(over()).toBe(false);
    s.tiles['dudley.0'] = tile(0, 'coal', 1, 1);
    expect(over()).toBe(true);
    s.tiles['dudley.0'] = tile(0, 'coal', 2, 1);
    expect(over()).toBe(false);
  });

  it('keeps each era to its own tiles', () => {
    const s = position({ era: 'rail' });
    give(s, 0, { ...hand('dudley'), money: 99 });
    expect(buildOptions(s, 0).every((o) => o.industry === 'pottery')).toBe(true);
    advance(s, 0, 'pottery', 5);
    s.links['stone-stafford'] = 1;
    s.links['stoke-stone'] = 1;
    s.links['stoke-warrington'] = 1;
    expect(buildOptions(s, 0).some((o) => o.space === 'stafford.1')).toBe(true);
    expect(buildOptions({ ...s, era: 'canal' }, 0).some((o) => o.space === 'stafford.1')).toBe(false);
  });

  it('ships coal to the market only when joined to a merchant town', () => {
    const s = position();
    s.market.coal = 11;
    give(s, 0, hand('coalbrookdale', 'coalbrookdale'));
    const build: Action = { type: 'build', card: 'coalbrookdale', space: 'coalbrookdale.2', industry: 'coal' };
    const alone = applyAction(s, build);
    expect(alone.tiles['coalbrookdale.2']?.stock).toBe(2);
    s.links['coalbrookdale-shrewsbury'] = 1;
    const joined = applyAction(s, build);
    expect(joined.tiles['coalbrookdale.2']).toMatchObject({ stock: 0, flipped: true });
    expect(joined.market.coal).toBe(13);
    // £5 for the mine, then £2 and £1 back.
    expect(joined.players[0]).toMatchObject({ money: 17 - 5 + 3, spent: 5, income: 14 });
  });

  it('ships iron from anywhere, dearest spaces first', () => {
    const s = position({ tiles: { 'cannock.1': tile(1, 'coal', 1, 2) }, links: { 'cannock-wolverhampton': 1, 'wolverhampton-dudley': 1 } });
    s.market.iron = 0;
    give(s, 0, hand('dudley'));
    const after = applyAction(s, { type: 'build', card: 'dudley', space: 'dudley.1', industry: 'iron' });
    expect(after.players[0]?.money).toBe(17 - 5 + 5 + 5 + 4 + 4);
    expect(after.tiles['cannock.1']?.stock).toBe(1);
  });
});

describe('coal, iron and beer', () => {
  it('takes coal from the nearest mine and asks when two are as near', () => {
    const s = position({
      tiles: { 'cannock.1': tile(1, 'coal', 1, 2), 'coalbrookdale.2': tile(1, 'coal', 1, 2) },
      links: { 'wolverhampton-dudley': 0, 'cannock-wolverhampton': 1 },
    });
    expect(coalSources(s, ['dudley'])).toEqual(['cannock.1']);
    s.links['wolverhampton-coalbrookdale'] = 1;
    expect(coalSources(s, ['dudley'])).toEqual(['cannock.1', 'coalbrookdale.2']);
    give(s, 0, hand('dudley', 'dudley'));
    const asked = applyAction(s, { type: 'build', card: 'dudley', space: 'dudley.1', industry: 'iron' });
    expect(asked.phase).toBe('settle');
    const done = applyAction(asked, { type: 'take', from: 'coalbrookdale.2' });
    expect(done.tiles['coalbrookdale.2']?.stock).toBe(1);
    expect(done.phase).toBe('action');
  });

  it('needs a merchant town to buy coal, and none to buy iron', () => {
    const s = position();
    give(s, 0, { ...hand('dudley'), money: 30 });
    expect(can(s, { type: 'build', space: 'dudley.1' })).toBe(false);
    s.links = { 'wolverhampton-dudley': 1, 'wolverhampton-coalbrookdale': 1, 'coalbrookdale-shrewsbury': 1 };
    const after = applyAction(s, { type: 'build', card: 'dudley', space: 'dudley.1', industry: 'iron' });
    expect(after.market.coal).toBe(12);
    expect(after.players[0]?.spent).toBe(6);
  });

  it('uses own beer from afar, a rival brewery only when joined', () => {
    const s = position({
      tiles: { 'worcester.0': tile(0, 'cotton', 1), 'burton.1': tile(1, 'brewery', 1, 1) },
      links: { 'worcester-gloucester': 0 },
      merchants: [{ town: 'gloucester', demand: 'cotton', beer: false }],
    });
    expect(saleOptions(s, 0)).toHaveLength(0);
    s.tiles['burton.1'] = tile(0, 'brewery', 1, 1);
    expect(saleOptions(s, 0)).toHaveLength(1);
  });
});

describe('railways', () => {
  const rails = (): GameState => {
    const s = position({ era: 'rail', tiles: { 'dudley.0': tile(0, 'coal', 2, 3) } });
    give(s, 0, { ...hand('dudley', 'dudley', 'dudley'), money: 40 });
    return s;
  };

  it('costs £5 and a coal, and offers a second for £10 and a beer', () => {
    const s = rails();
    const lay: Action = { type: 'network', card: 'dudley', route: 'dudley-birmingham' };
    const dry = applyAction(s, lay);
    expect(dry.phase).toBe('action');
    expect(dry.players[0]?.spent).toBe(5);
    s.tiles['burton.1'] = tile(0, 'brewery', 2, 1);
    const one = applyAction(s, lay);
    expect(one.phase).toBe('more');
    const two = applyAction(one, { type: 'moreNetwork', route: 'birmingham-oxford' });
    expect(two.players[0]?.spent).toBe(15);
    expect(two.tiles['dudley.0']?.stock).toBe(1);
    expect(two.tiles['burton.1']?.flipped).toBe(true);
    expect(two.actionsLeft).toBe(1);
    expect(applyAction(one, { type: 'enough' }).actionsLeft).toBe(1);
  });

  it('never uses merchant beer for railways', () => {
    const s = rails();
    s.merchants = [{ town: 'oxford', demand: 'cotton', beer: true }];
    expect(applyAction(s, { type: 'network', card: 'dudley', route: 'dudley-birmingham' }).phase).toBe('action');
  });

  it('joins both towns and the farm with the Severn link', () => {
    const s = position({ links: { 'kidderminster-worcester-southFarm': 0 } });
    expect([...networkOf(s, 0)].sort()).toEqual(['kidderminster', 'southFarm', 'worcester']);
  });
});

describe('selling', () => {
  const mills = (): GameState => {
    const s = position({
      tiles: { 'worcester.0': tile(0, 'cotton', 1), 'birmingham.0': tile(0, 'goods', 1) },
      links: { 'worcester-gloucester': 0, 'worcester-birmingham': 1, 'birmingham-oxford': 1 },
      merchants: [
        { town: 'gloucester', demand: 'cotton', beer: true },
        { town: 'oxford', demand: 'goods', beer: true },
      ],
    });
    return s;
  };
  const sell = (card: string): Action => ({ type: 'sell', card: card as never, space: 'worcester.0', merchant: 0 });

  it('sells several tiles in one action and hands out the merchants’ gifts', () => {
    const s = mills();
    const [card = 'dudley'] = s.players[0]?.hand ?? [];
    const gift = applyAction(s, sell(card));
    expect(gift.phase).toBe('settle');
    expect(can(gift, { type: 'gift', industry: 'pottery' })).toBe(false);
    const more = applyAction(gift, { type: 'gift', industry: 'coal' });
    expect(more.players[0]?.mat.coal[0]).toBe(2);
    expect(more.phase).toBe('more');
    const done = applyAction(more, { type: 'moreSell', space: 'birmingham.0', merchant: 1 });
    // Cotton 5 steps, goods 5, and 2 from Oxford.
    expect(done.players[0]?.income).toBe(22);
    expect(done.merchants.some((m) => m.beer)).toBe(false);
    expect(done.actionsLeft).toBe(1);
  });

  it('asks whose beer to use when there is a choice', () => {
    const s = mills();
    s.tiles['burton.1'] = tile(0, 'brewery', 1, 1);
    const asked = applyAction(s, sell(s.players[0]?.hand[0] ?? ''));
    expect(getLegalActions(asked)).toEqual([
      { type: 'take', from: 'burton.1' },
      { type: 'take', from: 'merchant' },
    ]);
  });
});

describe('the other actions', () => {
  it('develops one or two tiles for an iron each, but never a light bulb', () => {
    const s = position();
    const [card = 'dudley'] = s.players[0]?.hand ?? [];
    expect(can(s, { type: 'develop', industry: 'pottery' })).toBe(false);
    const one = applyAction(s, { type: 'develop', card, industry: 'goods' });
    const two = applyAction(one, { type: 'moreDevelop', industry: 'goods' });
    expect(two.players[0]?.mat.goods).toHaveLength(9);
    expect(two.players[0]?.spent).toBe(4);
    expect(two.actionsLeft).toBe(1);
  });

  it('lends £30 for three levels of income', () => {
    const s = position();
    const [card = 'dudley'] = s.players[0]?.hand ?? [];
    give(s, 0, { income: 19 });
    const after = applyAction(s, { type: 'loan', card });
    expect(after.players[0]).toMatchObject({ money: 47, income: topSpace(2) });
    give(s, 0, { income: 2 });
    expect(types(s).has('loan')).toBe(false);
  });

  it('scouts two wild cards for three others, unless one is in hand', () => {
    const s = position();
    give(s, 0, hand('dudley', 'stafford', 'burton', 'walsall'));
    const after = applyAction(s, { type: 'scout', card: 'burton', card2: 'dudley', card3: 'stafford' });
    expect(after.players[0]?.hand).toEqual(['walsall', 'wildTown', 'wildIndustry']);
    expect(types(after).has('scout')).toBe(false);
    const used = applyAction(after, { type: 'pass', card: 'wildTown' });
    expect(used.discard).not.toContain('wildTown');
  });
});

describe('rounds and eras', () => {
  const finish = (s: GameState): GameState => {
    let next = s;
    const { turn } = s;
    while (next.turn === turn) {
      const actions = getLegalActions(next);
      next = applyAction(next, actions.find((a) => a.type === 'pass') ?? (actions[0] as Action));
    }
    return next;
  };

  it('puts the thriftiest player first and pays income', () => {
    const s = position({ orderIndex: 1, chooser: 1 });
    give(s, 0, { spent: 9, income: 14 });
    const after = finish(s);
    expect(after.order).toEqual([1, 0]);
    expect(after.players.map((p) => p.money)).toEqual([19, 17]);
    expect(after.players[0]?.spent).toBe(0);
  });

  it('makes a player sell tiles, then lose points, to cover negative income', () => {
    const s = position({ orderIndex: 1, chooser: 1, tiles: { 'dudley.0': tile(0, 'coal', 2, 3) } });
    give(s, 0, { money: 1, income: 0, vp: 3 });
    const asked = finish(s);
    expect(asked).toMatchObject({ phase: 'shortfall', chooser: 0 });
    const after = applyAction(asked, { type: 'liquidate', space: 'dudley.0' });
    // £1 and £3 for the mine leave £6 unpaid, but there are only 3 points.
    expect(after.players[0]).toMatchObject({ money: 0, vp: 0 });
    expect(after.phase).toBe('action');
  });

  it('scores the Canal Era, clears level 1 and starts the Rail Era', () => {
    const s = position({ round: 10, orderIndex: 1, chooser: 1, deck: [] });
    give(s, 0, { hand: [] });
    give(s, 1, { hand: s.players[1]?.hand.slice(0, 2) ?? [] });
    s.tiles = { 'dudley.0': tile(0, 'coal', 1, 0, true), 'worcester.0': tile(0, 'cotton', 3, 0, true) };
    s.links = { 'kidderminster-dudley': 0, 'worcester-gloucester': 1 };
    s.discard = fullDeck(2).slice(0, 36);
    s.merchants.forEach((m) => (m.beer = false));
    expect(eraPoints(s)).toEqual([
      { links: 2, tiles: 10 },
      { links: 3, tiles: 0 },
    ]);
    const after = finish(s);
    expect(after).toMatchObject({ era: 'rail', round: 1, actionsLeft: 2, links: {} });
    expect(after.players.map((p) => p.vp)).toEqual([12, 3]);
    expect(Object.keys(after.tiles)).toEqual(['worcester.0']);
    expect(after.merchants.every((m) => m.beer === (m.demand !== 'none'))).toBe(true);
    expect(after.players.every((p) => p.hand.length === 8 && p.links === 14)).toBe(true);
  });

  it('breaks ties by income, then money, and otherwise shares the place', () => {
    const s = position({}, 4);
    give(s, 0, { vp: 50 });
    give(s, 1, { vp: 50, income: 20 });
    give(s, 2, { vp: 50, money: 20 });
    give(s, 3, { vp: 50 });
    expect(ranking(s)).toEqual([[1], [2], [0, 3]]);
  });
});

describe('what others may see', () => {
  it('hides hands, the deck and the seed, but not wild cards', () => {
    const s = position({}, 3);
    give(s, 1, { hand: ['wildTown', 'dudley', 'dudley'] });
    const seen = getVisibleState(s, 0);
    expect(seen.players[0]?.hand).toEqual(s.players[0]?.hand);
    expect(seen.players[1]?.hand[0]).toBe('wildTown');
    expect(seen.config.seed).toBe(0);
    // Shuffling what is hidden changes nothing that can be seen.
    const other = position({}, 3);
    give(other, 1, { hand: ['wildTown', 'dudley', 'dudley'] });
    other.deck.reverse();
    other.rng = 5;
    expect(getVisibleState(other, 0)).toEqual(seen);
    expect(getVisibleState(s, -1).players[0]?.hand).toHaveLength(8);
  });
});

describe('taking back', () => {
  it('returns to any position of the current turn, not beyond', () => {
    let table = newTable(configFor(2, 5));
    const start = table;
    const pass = (): Action => getLegalActions(table.state).find((a) => a.type === 'pass') as Action;
    table = play(table, pass(), null);
    expect(table.trail.states).toHaveLength(1);
    expect(rewind(table, 0)).toEqual(start);
    table = play(table, { type: 'endTurn' }, null);
    expect(table.trail.states).toHaveLength(0);
  });
});
