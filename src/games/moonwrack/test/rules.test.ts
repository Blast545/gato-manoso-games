import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions } from '../engine/actions';
import { ALL_CARDS, CURIOS, FIGUREHEADS, GOAL, LANDMARKS, LANTERNS, PACK_SIZE, WRECKERS, cardOf } from '../engine/data';
import {
  canWake, costFor, payment, pointsOf, shortage, sizeOf, stormLoss, winners,
} from '../engine/queries';
import { createInitialState } from '../engine/setup';
import type { Action, GameState, Player, Purse } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { rules } from '../rules';
import { configFor } from './selfplay';

const EMPTY: Purse = { ember: 0, brine: 0, moss: 0, gloam: 0, pearl: 0 };

/** A game in hour 1 with bare tables: wreckers and lanterns that do nothing yet. */
function midgame(players = 2): GameState {
  const s = createInitialState(configFor(players, 1), 1);
  s.phase = 'play';
  s.round = 1;
  s.lead = s.chooser = 0;
  s.players.forEach((p) => {
    p.offers = [];
    p.hand = [];
    p.purse = { ...EMPTY };
  });
  return s;
}
const at = (s: GameState, i: number): Player => {
  const p = s.players[i];
  if (!p) throw new Error(`no player ${i}`);
  return p;
};
const uses = (s: GameState, card: string): Action[] =>
  getLegalActions(s).filter((a) => a.type === 'use' && a.card === card);
const retire = (s: GameState): GameState => {
  const action = getLegalActions(s).find((a) => a.type === 'retire');
  if (!action) throw new Error('cannot retire');
  return applyAction(s, action);
};

describe('the cards', () => {
  it('have unique ids and names, and enough of each', () => {
    const all = [...CURIOS, ...WRECKERS, ...LANDMARKS, ...FIGUREHEADS, ...LANTERNS];
    expect(ALL_CARDS).toHaveLength(all.length);
    expect(new Set(all.map((c) => c.name)).size).toBe(all.length);
    expect(CURIOS.length).toBeGreaterThanOrEqual(4 * PACK_SIZE);
    for (const c of CURIOS) expect(sizeOf(c.scrap ?? {})).toBe(2);
  });
});

describe('packing', () => {
  it('keeps four curios and a wrecker, then lanterns go from the last seat', () => {
    let s = createInitialState(configFor(3, 5), 5);
    const { lead } = s;
    for (let i = 0; i < 3; i++) {
      expect(getLegalActions(s)).toHaveLength(2 * 126);
      s = applyAction(s, getLegalActions(s)[i] as Action);
    }
    expect(s.phase).toBe('lantern');
    expect(s.chooser).toBe((lead + 2) % 3);
    for (const p of s.players) {
      expect([p.hand.length, p.satchel.length]).toEqual([4, 5]);
      expect(p.wrecker).not.toBeNull();
    }
    for (let i = 0; i < 3; i++) s = applyAction(s, getLegalActions(s)[0] as Action);
    expect([s.phase, s.round, s.chooser]).toEqual(['play', 1, lead]);
  });
});

describe('paying', () => {
  it('uses pearls only for what is missing', () => {
    expect(payment({ ...EMPTY, ember: 1, pearl: 2 }, { ember: 2, brine: 1 })).toEqual({ ember: 1, pearl: 2 });
    expect(payment({ ...EMPTY, ember: 2, pearl: 2 }, { ember: 2 })).toEqual({ ember: 2 });
    expect(payment({ ...EMPTY, ember: 1, pearl: 1 }, { ember: 2, pearl: 1 })).toBeNull();
    expect(shortage({ ...EMPTY, ember: 1, pearl: 1 }, { ember: 2, brine: 1, pearl: 1 })).toEqual({ ember: 1, brine: 1 });
  });

  it('applies discounts, never below nothing', () => {
    const s = midgame();
    at(s, 0).wrecker = 'osric';
    expect(costFor(at(s, 0), cardOf('cinderclaw'))).toEqual({ brine: 0, moss: 0 });
    expect(costFor(at(s, 0), cardOf('candle'))).toEqual(cardOf('candle').cost);
  });
});

describe('actions', () => {
  it('scraps a curio for its parts or a pearl, with bonuses', () => {
    const s = midgame();
    at(s, 0).hand = ['candle'];
    at(s, 0).wrecker = 'bram';
    const parts = applyAction(s, { type: 'scrap', card: 'candle', into: 'parts' });
    expect(at(parts, 0).purse).toEqual({ ...EMPTY, ember: 3, moss: 1 });
    expect(at(parts, 0).scrap).toEqual(['candle']);
    expect(at(applyAction(s, { type: 'scrap', card: 'candle', into: 'pearl' }), 0).purse.pearl).toBe(1);
    expect(at(s, 0).hand).toEqual(['candle']);
  });

  it('tires a card on use, unless it works any time', () => {
    let s = midgame();
    const p = at(s, 0);
    p.table = ['bucketchain'];
    p.purse.brine = 4;
    s = applyAction(s, { type: 'use', card: 'bucketchain', power: 0 });
    expect(s.tired).toEqual([]);
    s.chooser = 0;
    s = applyAction(s, { type: 'use', card: 'bucketchain', power: 1 });
    expect(s.tired).toEqual(['bucketchain']);
    s.chooser = 0;
    expect(uses(s, 'bucketchain')).toEqual([{ type: 'use', card: 'bucketchain', power: 0 }]);
  });

  it('wakes tired cards, but never another waker', () => {
    const s = midgame();
    at(s, 0).table = ['cuckoo', 'windingkey', 'tidecat'];
    at(s, 0).purse.gloam = 1;
    s.tired = ['windingkey', 'tidecat'];
    expect(canWake('windingkey')).toBe(true);
    expect(uses(s, 'cuckoo')).toEqual([{ type: 'use', card: 'cuckoo', power: 0, wake: 'tidecat' }]);
    expect(applyAction(s, uses(s, 'cuckoo')[0] as Action).tired).toEqual(['windingkey', 'cuckoo']);
  });

  it('claims landmarks only when the tide has uncovered them', () => {
    const s = midgame();
    s.shore = ['bakery', 'palace'];
    at(s, 0).purse = { ember: 9, brine: 9, moss: 9, gloam: 9, pearl: 1 };
    const claims = getLegalActions(s).filter((a) => a.type === 'claim' && s.shore.includes(a.card));
    expect(claims).toEqual([{ type: 'claim', card: 'bakery' }]);
    expect(() => applyAction(s, { type: 'claim', card: 'palace' })).toThrow('under water');
    const after = applyAction(s, claims[0] as Action);
    expect(pointsOf(after, 0)).toBe(1);
    after.chooser = 0;
    expect(pointsOf(applyAction(after, { type: 'use', card: 'bakery', power: 0 }), 0)).toBe(2);
  });

  it('refills the figureheads', () => {
    const s = midgame();
    const [card = ''] = s.figureheads;
    at(s, 0).purse.pearl = 5;
    const after = applyAction(s, { type: 'claim', card });
    expect(after.figureheads).toHaveLength(3);
    expect(after.figureheads).not.toContain(card);
  });

  it('draws the scrapped curios again when the satchel is empty', () => {
    const s = midgame();
    at(s, 0).scrap = ['candle', 'mask'];
    const after = retire(s);
    expect(at(after, 0).hand.length + at(after, 0).satchel.length).toBe(2);
    expect(at(after, 0).scrap).toEqual([]);
  });

  it('offers no use that would change nothing', () => {
    const s = midgame();
    at(s, 0).table = ['reedheron', 'inkmother'];
    expect(uses(s, 'reedheron')).toEqual([]);
    at(s, 1).retired = true;
    expect(uses(s, 'inkmother')).toEqual([]);
  });
});

describe('storms', () => {
  it('take from the most plentiful kind, and never pearls', () => {
    expect(stormLoss({ ...EMPTY, ember: 3, moss: 2, pearl: 9 }, 3)).toEqual({ ember: 2, moss: 1 });
    expect(stormLoss({ ...EMPTY, pearl: 4 }, 3)).toEqual({});
  });

  it('spare the retired and the sheltered', () => {
    const s = midgame(4);
    at(s, 0).table = ['inkmother'];
    for (const i of [1, 2, 3]) at(s, i).purse.moss = 5;
    at(s, 2).retired = true;
    at(s, 3).table = ['hermit'];
    const after = applyAction(s, { type: 'use', card: 'inkmother', power: 0 });
    expect([1, 2, 3].map((i) => at(after, i).purse.moss)).toEqual([3, 5, 5]);
  });
});

describe('hours', () => {
  it('begin with the first to retire, after everyone gathers', () => {
    let s = midgame(3);
    at(s, 1).table = ['candle'];
    s.tired = ['candle'];
    s.chooser = 1;
    s = retire(retire(retire(s)));
    expect([s.round, s.chooser]).toEqual([2, 1]);
    expect(at(s, 1).purse.ember).toBe(2);
    expect(s.tired).toEqual([]);
  });

  it('do not let a player keep the same lantern', () => {
    const s = midgame();
    at(s, 0).lantern = 'pilot';
    s.jetty = ['storm', 'rag'];
    const lanterns = getLegalActions(s).flatMap((a) => (a.type === 'retire' ? [a.lantern] : []));
    expect(lanterns).toEqual(['storm', 'rag']);
    expect(applyAction(s, { type: 'retire', lantern: 'rag' }).jetty).toEqual(['storm', 'pilot']);
  });

  it('end the game only once everyone has retired', () => {
    let s = midgame();
    at(s, 0).table = ['palace'];
    s.lamps = { palace: GOAL };
    s = retire(s);
    expect(s.phase).toBe('play');
    s = retire(s);
    expect(s.phase).toBe('over');
    expect(winners(s)).toEqual([0]);
  });

  it('break ties by essences, pearls counting double, and else share', () => {
    const s = midgame();
    at(s, 0).purse.pearl = 1;
    at(s, 1).purse.ember = 2;
    expect(winners(s)).toEqual([0, 1]);
    at(s, 1).purse.ember = 3;
    expect(winners(s)).toEqual([1]);
  });
});

describe('what a player may see', () => {
  /** The same game with everything seat 0 cannot see moved around. */
  const reorder = (s: GameState): GameState => {
    const other = structuredClone(s);
    const [a, b] = [at(other, 0), at(other, 1)];
    a.satchel.reverse();
    const pool = [...b.hand, ...b.satchel, ...other.unused].reverse();
    b.hand = pool.splice(0, b.hand.length);
    b.satchel = pool.splice(0, b.satchel.length);
    other.unused = pool;
    other.figureheadDeck.reverse();
    other.rng = 12345;
    other.config.seed = 99;
    return other;
  };

  it('is the same whatever is hidden', () => {
    let s = createInitialState(configFor(2, 3), 3);
    while (s.phase !== 'play') s = applyAction(s, getLegalActions(s)[0] as Action);
    expect(getVisibleState(reorder(s), 0)).toEqual(getVisibleState(s, 0));
    expect(at(getVisibleState(s, 0), 0).hand).toEqual(at(s, 0).hand);
  });

  it('does not show whom a rival chose while others are packing', () => {
    let s = createInitialState(configFor(2, 3), 3);
    const first = s.chooser;
    s = applyAction(s, getLegalActions(s)[0] as Action);
    const seen = getVisibleState(s, 1 - first);
    expect(at(seen, first).wrecker).toBeNull();
    expect(at(seen, 1 - first).offers).toEqual(at(s, 1 - first).offers);
    expect(JSON.stringify(rules.view(s, 1 - first))).not.toContain(`"seed":${s.config.seed}`);
  });
});
