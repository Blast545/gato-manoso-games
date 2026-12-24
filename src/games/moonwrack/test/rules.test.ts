import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions } from '../engine/actions';
import { ALL_CARDS, CURIOS, FIGUREHEADS, GOAL, LANDMARKS, LANTERNS, OPENING_HAND, PACK_SIZE, WRECKERS, cardOf } from '../engine/data';
import {
  canWake, costFor, payment, pointsOf, shortage, stormLoss, winners,
} from '../engine/queries';
import { createInitialState } from '../engine/setup';
import type { Action, GameState, Player, Purse } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { rules } from '../rules';
import { checkInvariants } from './invariants';
import { botChooser, configFor } from './selfplay';

const EMPTY: Purse = { ember: 0, brine: 0, moss: 0, gloam: 0, pearl: 0 };

/** A game in hour 1 with bare tables: wreckers and lanterns that do nothing yet. */
function midgame(players = 2): GameState {
  const s = createInitialState(configFor(players, 1), 1);
  s.phase = 'play';
  s.round = 1;
  s.lead = s.chooser = 0;
  s.players.forEach((p) => {
    p.offers = [];
    p.packet = [];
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
  });
});

describe('packing', () => {
  const first = (s: GameState): GameState => applyAction(s, getLegalActions(s)[0] as Action);

  it('passes packets one way, then the other, until everyone has eight curios', () => {
    let s = createInitialState(configFor(3, 5), 5);
    const everyone = (): void => {
      for (let i = 0; i < 3; i++) s = first(s);
    };
    const rest = (): string[] => at(s, 0).packet.slice(1);
    let passed = rest();
    everyone();
    expect(at(s, 1).packet).toEqual(passed);
    everyone();
    const last = at(s, 0).packet[1];
    everyone();
    // The last curio of a packet is no choice, and goes round as well.
    expect(at(s, 1).hand[3]).toBe(last);
    expect(s.players.map((p) => [p.hand.length, p.packet.length])).toEqual(Array(3).fill([4, 4]));
    passed = rest();
    everyone();
    expect(at(s, 2).packet).toEqual(passed);
    everyone();
    everyone();
    expect(s.phase).toBe('pack');
    for (const p of s.players) expect([p.hand.length, p.packet.length]).toEqual([PACK_SIZE, 0]);
  });

  it('draws a hand, then lanterns go from the last seat', () => {
    let s = createInitialState(configFor(3, 5), 5);
    const { lead } = s;
    while (s.phase === 'draft') s = first(s);
    for (let i = 0; i < 3; i++) {
      expect(getLegalActions(s)).toHaveLength(2);
      s = first(s);
    }
    expect(s.phase).toBe('lantern');
    expect(s.chooser).toBe((lead + 2) % 3);
    for (const p of s.players) {
      expect([p.hand.length, p.satchel.length]).toEqual([OPENING_HAND, PACK_SIZE - OPENING_HAND]);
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
  it('scraps a curio for any two essences or a pearl, with bonuses', () => {
    const s = midgame();
    at(s, 0).hand = ['candle'];
    at(s, 0).wrecker = 'bram';
    expect(getLegalActions(s).filter((a) => a.type === 'scrap')).toHaveLength(11);
    const parts = applyAction(s, { type: 'scrap', card: 'candle', into: ['brine', 'brine'] });
    expect(at(parts, 0).purse).toEqual({ ...EMPTY, brine: 2, ember: 1, moss: 1 });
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

  it('keeps essences on a card until the next hour', () => {
    let s = midgame();
    at(s, 0).table = ['seedjar'];
    at(s, 0).purse.ember = 1;
    s = applyAction(s, { type: 'use', card: 'seedjar', power: 0 });
    expect(s.stowed).toEqual({ seedjar: { moss: 4 } });
    expect(at(s, 0).purse).toEqual(EMPTY);
    s = retire(retire(s));
    // The jar also brings one every hour.
    expect(at(s, 0).purse.moss).toBe(5);
    expect(s.stowed).toEqual({});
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
  /** Seat 0 raises a storm of 2 over three rivals with something to lose. */
  const raise = (prepare: (s: GameState) => void): GameState => {
    const s = midgame(4);
    at(s, 0).table = ['inkmother'];
    for (const i of [1, 2, 3]) at(s, i).purse.moss = 5;
    prepare(s);
    return applyAction(s, { type: 'use', card: 'inkmother', power: 0 });
  };
  const moss = (s: GameState): number[] => [1, 2, 3].map((i) => at(s, i).purse.moss);

  it('take moss, or two others for each that is missing, and never pearls', () => {
    expect(stormLoss({ ...EMPTY, ember: 3, moss: 2, pearl: 9 }, 2)).toEqual({ moss: 2 });
    expect(stormLoss({ ...EMPTY, ember: 3, brine: 2, moss: 1, pearl: 9 }, 2)).toEqual({ moss: 1, ember: 2 });
    expect(stormLoss({ ...EMPTY, ember: 1, pearl: 4 }, 3)).toEqual({ ember: 1 });
  });

  it('spare the retired, and hit at once whoever has no answer', () => {
    const s = raise((before) => (at(before, 2).retired = true));
    expect([moss(s), s.storm, s.chooser]).toEqual([[3, 5, 3], null, 1]);
  });

  it('let players hide, throw a curio overboard or take it, then play goes on', () => {
    let s = raise((before) => {
      at(before, 1).table = ['hermit'];
      at(before, 2).hand = ['candle'];
      at(before, 3).hand = ['mask'];
    });
    expect(s.chooser).toBe(1);
    expect(getLegalActions(s)).toEqual([{ type: 'brace' }, { type: 'shelter', card: 'hermit' }]);
    expect(() => applyAction(s, { type: 'retire', lantern: s.jetty[0] ?? '' })).toThrow('not possible now');
    s = applyAction(s, { type: 'shelter', card: 'hermit' });
    expect([s.chooser, s.tired]).toEqual([2, ['inkmother', 'hermit']]);
    s = applyAction(s, { type: 'overboard', card: 'candle' });
    expect([s.chooser, at(s, 2).scrap]).toEqual([3, ['candle']]);
    s = applyAction(s, { type: 'brace' });
    expect([moss(s), s.storm, s.chooser]).toEqual([[5, 5, 3], null, 1]);
    // A shelter works once an hour, and seat 2 has nothing left to throw.
    s.chooser = 3;
    at(s, 3).table = ['puffer'];
    s = applyAction(s, { type: 'use', card: 'puffer', power: 0 });
    expect(moss(s)).toEqual([4, 4, 3]);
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

  it('give the first to retire a point until the next one', () => {
    let s = midgame();
    s = retire(s);
    expect([pointsOf(s, 0), pointsOf(s, 1)]).toEqual([1, 0]);
    s.jetty = ['pilot', 'storm'];
    s = retire(s);
    expect([s.round, s.chooser]).toEqual([2, 0]);
    expect(pointsOf(s, 0)).toBe(at(s, 0).lantern === 'keeper' ? 1 : 0);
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
    const pool = [...b.packet, ...b.hand, ...b.satchel, ...other.unused].reverse();
    b.packet = pool.splice(0, b.packet.length);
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
    s = applyAction(s, getLegalActions(s)[0] as Action);
    expect(getVisibleState(reorder(s), 0)).toEqual(getVisibleState(s, 0));
    while (s.phase !== 'play') s = applyAction(s, getLegalActions(s)[0] as Action);
    expect(getVisibleState(reorder(s), 0)).toEqual(getVisibleState(s, 0));
    expect(at(getVisibleState(s, 0), 0).hand).toEqual(at(s, 0).hand);
  });

  it('does not show whom a rival chose while others are packing', () => {
    let s = createInitialState(configFor(2, 3), 3);
    while (s.phase === 'draft') s = applyAction(s, getLegalActions(s)[0] as Action);
    const first = s.chooser;
    s = applyAction(s, getLegalActions(s)[0] as Action);
    const seen = getVisibleState(s, 1 - first);
    expect(at(seen, first).wrecker).toBeNull();
    expect(at(seen, 1 - first).offers).toEqual(at(s, 1 - first).offers);
    expect(JSON.stringify(rules.view(s, 1 - first))).not.toContain(`"seed":${s.config.seed}`);
  });
});

describe('online games from before there was a draft', () => {
  it('go on from where they were', () => {
    let s = createInitialState(configFor(2, 3), 3);
    s.phase = 'pack';
    // Nine curios were dealt at once.
    for (const p of s.players) p.hand = [...p.packet, ...s.unused.splice(0, 5)];
    for (const p of s.players as Partial<Player>[]) delete p.packet;
    delete (s as Partial<GameState>).storm;
    delete (s as Partial<GameState>).stowed;
    while (s.phase !== 'over') {
      expect(rules.view(s, 0).stowed).toBeDefined();
      s = applyAction(s, botChooser(s));
      checkInvariants(s);
    }
    expect(winners(s).length).toBeGreaterThan(0);
  });
});
