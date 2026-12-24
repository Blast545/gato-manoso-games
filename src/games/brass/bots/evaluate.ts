// How good a position looks to one player, in points. Weighs what is already
// certain (points, turned tiles, links) and what is likely still to come.

import {
  INCOME_MAX,
  INDUSTRIES,
  ROUNDS,
  SELLABLE,
  buys,
  incomeLevel,
  isIndustryCard,
  isWild,
  tileSpec,
} from '../engine/data';
import type { CardId } from '../engine/data';
import { SPACES_AT } from '../engine/map';
import type { Place } from '../engine/map';
import { isMerchantTown, linkPoints, must, reach, routeOf, spaceOf } from '../engine/queries';
import type { GameState, Tile } from '../engine/types';

export interface Weights {
  /** Points per pound while there is time to spend it. */
  money: number;
  /** Rounds of play before the end at which money starts to lose its worth. */
  moneyFade: number;
  /** Pounds beyond these are worth less, as only so much fits in a turn. */
  purse: number;
  /** Worth of a pound received later, next to one in hand. */
  income: number;
  /** Chance to turn over, by how far along a tile is. */
  sellReady: number;
  sellNoBeer: number;
  sellNoRoute: number;
  /** Rounds before the end of an era at which hopes start to fade. */
  patience: number;
  coalJoined: number;
  coalAlone: number;
  iron: number;
  /** Chance that a player's first barrels are drunk, and what remains of it for each more. */
  beer: number;
  beerGlut: number;
  beerGlutRail: number;
  /** Part of a link's possible points counted before the tiles turn over. */
  linkHope: number;
  linkEmpty: number;
  /** Worth of having cleared a level off the own board. */
  progress: number;
  card: number;
  wild: number;
  /** Part of the best rival's score subtracted. */
  rival: number;
}

/** Found by letting bots with slightly different weights play each other. */
export const WEIGHTS: Weights = {
  money: 0.23,
  moneyFade: 6.56,
  purse: 22,
  income: 0.35,
  sellReady: 0.42,
  sellNoBeer: 0.28,
  sellNoRoute: 0.11,
  patience: 2.2,
  coalJoined: 0.52,
  coalAlone: 0.18,
  iron: 0.79,
  beer: 0.67,
  beerGlut: 0.4,
  beerGlutRail: 0.66,
  linkHope: 0.56,
  linkEmpty: 0.21,
  progress: 1.0,
  card: 0.3,
  wild: 2.44,
  rival: 0.13,
};

/** Rounds still to be played after the current one, in this era and in all. */
function roundsLeft(s: GameState): { era: number; game: number } {
  const perEra = ROUNDS[s.players.length] ?? 8;
  const era = perEra - s.round;
  return { era, game: era + (s.era === 'canal' ? perEra : 0) };
}

/** Whether `player` still has a turn before the era ends. */
function playsAgain(s: GameState, player: number, era: number): boolean {
  if (era > 0) return true;
  const at = s.order.indexOf(player);
  return at > s.orderIndex || (at === s.orderIndex && s.phase !== 'endTurn');
}

function turnChance(s: GameState, w: Weights, id: string, tile: Tile, beer: Set<string>): number {
  const spec = tileSpec(tile.industry, tile.level);
  if (SELLABLE.includes(tile.industry)) {
    const joined = reach(s, [spaceOf(id).place]);
    const buyers = s.merchants.filter((m) => joined.has(m.town) && buys(m.demand, tile.industry));
    if (buyers.length === 0) {
      return s.merchants.some((m) => buys(m.demand, tile.industry)) ? w.sellNoRoute : 0.02;
    }
    let barrels = buyers.some((m) => m.beer) ? 1 : 0;
    for (const at of beer) {
      const brewery = must(s.tiles[at], 'brewery');
      if (brewery.owner === tile.owner || joined.has(spaceOf(at).place)) barrels += brewery.stock;
    }
    return barrels >= spec.beer ? w.sellReady : w.sellNoBeer;
  }
  if (tile.industry === 'iron') return w.iron;
  if (tile.industry === 'brewery') {
    let ahead = 0;
    for (const at of beer) {
      const other = must(s.tiles[at], 'brewery');
      if (other.owner === tile.owner && (other.level < tile.level || (other.level === tile.level && at < id))) {
        ahead += 1;
      }
    }
    return w.beer * (s.era === 'canal' ? w.beerGlut : w.beerGlutRail) ** ahead;
  }
  const joined = reach(s, [spaceOf(id).place]);
  return [...joined.keys()].some(isMerchantTown) || joined.size > 3 ? w.coalJoined : w.coalAlone;
}

function playerValue(s: GameState, p: number, w: Weights, beer: Set<string>): number {
  const me = must(s.players[p], 'player');
  const left = roundsLeft(s);
  const active = playsAgain(s, p, left.era);
  const canal = s.era === 'canal';
  // A pound is only good for what can still be built with it.
  const poundAt = (rounds: number): number => w.money * Math.min(1, rounds / w.moneyFade);
  const now = left.game + (active ? 0.6 : 0);
  let future = 0;
  for (let rounds = left.game; rounds > 0; rounds--) future += poundAt(rounds);
  const incomeAt = (space: number): number =>
    incomeLevel(Math.min(INCOME_MAX, space)) * future * w.income;
  const purse = (money: number): number =>
    Math.min(money, w.purse) +
    0.5 * Math.min(Math.max(money - w.purse, 0), w.purse) +
    0.1 * Math.max(money - 2 * w.purse, 0);

  let value = me.vp + purse(me.money) * poundAt(now) + incomeAt(me.income);
  // Going under costs tiles and points.
  const next = me.money + incomeLevel(me.income);
  if (next < 0) value += next;

  const expected = new Map<string, number>();
  for (const [id, tile] of Object.entries(s.tiles)) {
    const spec = tileSpec(tile.industry, tile.level);
    let chance = 1;
    if (!tile.flipped) {
      chance = turnChance(s, w, id, tile, beer);
      if (spec.stock > 0) chance += (1 - chance) * (1 - tile.stock / spec.stock) * 0.6;
      // Time runs out, unless the tile stays for the next era.
      const stays = canal && tile.level > 1;
      if (!playsAgain(s, tile.owner, left.era)) chance *= stays ? 0.5 : 0.05;
      else chance *= Math.max(stays ? 0.6 : 0, Math.min(1, (left.era + 1) / w.patience));
    }
    expected.set(id, chance);
    if (tile.owner !== p) continue;
    const scorings = canal && tile.level > 1 ? (tile.flipped ? 2 : 1.7) : 1;
    value += chance * spec.vp * scorings;
    if (!tile.flipped) value += chance * (incomeAt(me.income + spec.income) - incomeAt(me.income));
  }

  const time = Math.min(1, left.era / 4);
  for (const [id, owner] of Object.entries(s.links)) {
    if (owner !== p) continue;
    for (const end of routeOf(id).ends) {
      value += linkPoints(s, end);
      for (const space of SPACES_AT.get(end) ?? []) {
        const tile = s.tiles[space.id];
        if (!tile) value += w.linkEmpty * time;
        else if (!tile.flipped) {
          value +=
            w.linkHope *
            (expected.get(space.id) ?? 0) *
            tileSpec(tile.industry, tile.level).links;
        }
      }
    }
  }

  const horizon = Math.min(1, left.game / 6);
  for (const industry of INDUSTRIES) {
    const lowest = me.mat[industry][0];
    if (lowest !== undefined) value += (lowest - 1) * w.progress * horizon;
  }
  for (const card of me.hand) value += cardWorth(s, card, w) * Math.min(1, left.game / 3);
  return value;
}

/** How much a card is worth keeping. */
export function cardWorth(s: GameState, card: CardId, w: Weights = WEIGHTS): number {
  if (isWild(card)) return w.wild;
  if (isIndustryCard(card)) return w.card * (card === 'breweryCard' || card === 'ironCard' ? 1.6 : 1.2);
  const spaces = SPACES_AT.get(card as Place) ?? [];
  const open = spaces.filter((x) => !s.tiles[x.id]).length;
  return w.card * Math.min(1.4, 0.25 + open * 0.4);
}

export function evaluate(s: GameState, p: number, w: Weights = WEIGHTS): number {
  const beer = new Set(
    Object.keys(s.tiles).filter(
      (id) => s.tiles[id]?.industry === 'brewery' && (s.tiles[id]?.stock ?? 0) > 0,
    ),
  );
  const mine = playerValue(s, p, w, beer);
  if (s.phase === 'over' || w.rival === 0) return mine;
  const others = s.players.map((_, i) => i).filter((i) => i !== p);
  return mine - w.rival * Math.max(...others.map((i) => playerValue(s, i, w, beer)));
}
