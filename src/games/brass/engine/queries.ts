// Read-only questions about a position: who is connected to what, where cubes
// and beer can come from, and what things cost.

import {
  MERCHANT_LINKS,
  MERCHANT_TOWNS,
  buyPrice,
  incomeLevel,
  tileSpec,
} from './data';
import type { Cube, Industry } from './data';
import { ROUTES_AT, ROUTE_BY_ID, SPACES_AT, SPACE_BY_ID } from './map';
import type { Place, Route, Space } from './map';
import type { GameState, Tile } from './types';

export function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`missing ${what}`);
  return value;
}

export const isMerchantTown = (place: string): boolean => place in MERCHANT_TOWNS;
export const spaceOf = (id: string): Space => must(SPACE_BY_ID.get(id), `space ${id}`);
export const routeOf = (id: string): Route => must(ROUTE_BY_ID.get(id), `route ${id}`);

/** Distance in links from any of `from` to every place joined to it. */
export function reach(state: GameState, from: readonly Place[]): Map<Place, number> {
  const distance = new Map<Place, number>(from.map((p) => [p, 0]));
  const queue = [...from];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i] as Place;
    const next = (distance.get(here) ?? 0) + 1;
    for (const route of ROUTES_AT.get(here) ?? []) {
      if (state.links[route.id] === undefined) continue;
      for (const end of route.ends) {
        if (distance.has(end)) continue;
        distance.set(end, next);
        queue.push(end);
      }
    }
  }
  return distance;
}

/** Places holding one of the player's tiles or touching one of their links. */
export function networkOf(state: GameState, player: number): Set<Place> {
  const places = new Set<Place>();
  for (const [id, tile] of Object.entries(state.tiles)) {
    if (tile.owner === player) places.add(spaceOf(id).place);
  }
  for (const [id, owner] of Object.entries(state.links)) {
    if (owner === player) for (const end of routeOf(id).ends) places.add(end);
  }
  return places;
}

/** With nothing on the board, a player may start anywhere. */
export function hasNothing(state: GameState, player: number): boolean {
  return (
    !Object.values(state.tiles).some((t) => t.owner === player) &&
    !Object.values(state.links).includes(player)
  );
}

const stocked = (state: GameState, industry: Industry): [string, Tile][] =>
  Object.entries(state.tiles).filter(([, t]) => t.industry === industry && t.stock > 0);

/** The nearest coal mines that still hold coal; several when they tie. */
export function coalSources(state: GameState, at: readonly Place[]): string[] {
  const distances = reach(state, at);
  let best = Infinity;
  let sources: string[] = [];
  for (const [id] of stocked(state, 'coal')) {
    const d = distances.get(spaceOf(id).place);
    if (d === undefined || d > best) continue;
    if (d < best) sources = [];
    best = d;
    sources.push(id);
  }
  return sources;
}

export const ironSources = (state: GameState): string[] => stocked(state, 'iron').map(([id]) => id);

/** Coal can be bought and sold wherever a merchant town is connected. */
export function reachesMarket(state: GameState, at: readonly Place[]): boolean {
  return [...reach(state, at).keys()].some(isMerchantTown);
}

/** Price of `count` cubes from the market when `cubes` are left there. */
export function marketCost(cube: Cube, cubes: number, count: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) total += buyPrice(cube, Math.max(0, cubes - i));
  return total;
}

/** What `count` coal at `at` costs, or null when it cannot be had. */
export function coalCost(state: GameState, at: readonly Place[], count: number): number | null {
  if (count === 0) return 0;
  const joined = reach(state, at);
  let free = 0;
  for (const [id, tile] of stocked(state, 'coal')) {
    if (joined.has(spaceOf(id).place)) free += tile.stock;
  }
  const bought = Math.max(0, count - free);
  if (bought > 0 && ![...joined.keys()].some(isMerchantTown)) return null;
  return marketCost('coal', state.market.coal, bought);
}

export function ironCost(state: GameState, count: number): number {
  const free = stocked(state, 'iron').reduce((n, [, t]) => n + t.stock, 0);
  return marketCost('iron', state.market.iron, Math.max(0, count - free));
}

/** Where the player can take beer for something at `at`; 'merchant' included. */
export function beerSources(
  state: GameState,
  player: number,
  at: readonly Place[],
  merchant: number | null,
): string[] {
  const joined = reach(state, at);
  const sources = stocked(state, 'brewery')
    .filter(([id, t]) => t.owner === player || joined.has(spaceOf(id).place))
    .map(([id]) => id);
  if (merchant !== null && state.merchants[merchant]?.beer) sources.push('merchant');
  return sources;
}

export function beerAvailable(
  state: GameState,
  player: number,
  at: readonly Place[],
  merchant: number | null,
): number {
  return beerSources(state, player, at, merchant).reduce(
    (n, id) => n + (id === 'merchant' ? 1 : (state.tiles[id]?.stock ?? 0)),
    0,
  );
}

/** Points a link touching this place gets from it right now. */
export function linkPoints(state: GameState, place: Place): number {
  if (isMerchantTown(place)) return MERCHANT_LINKS;
  let points = 0;
  for (const space of SPACES_AT.get(place) ?? []) {
    const tile = state.tiles[space.id];
    if (tile?.flipped) points += tileSpec(tile.industry, tile.level).links;
  }
  return points;
}

/** Points per player if the era ended now. */
export function eraPoints(state: GameState): { links: number; tiles: number }[] {
  const points = state.players.map(() => ({ links: 0, tiles: 0 }));
  for (const [id, owner] of Object.entries(state.links)) {
    const line = must(points[owner], 'player');
    for (const end of routeOf(id).ends) line.links += linkPoints(state, end);
  }
  for (const tile of Object.values(state.tiles)) {
    if (tile.flipped) must(points[tile.owner], 'player').tiles += tileSpec(tile.industry, tile.level).vp;
  }
  return points;
}

/** Players from first to last place; those in one group share it. */
export function ranking(state: GameState): number[][] {
  const key = (p: number): [number, number, number] => {
    const { vp, income, money } = must(state.players[p], 'player');
    return [vp, incomeLevel(income), money];
  };
  const compare = (a: number, b: number): number => {
    const [ka, kb] = [key(a), key(b)];
    return kb[0] - ka[0] || kb[1] - ka[1] || kb[2] - ka[2];
  };
  const groups: number[][] = [];
  for (const p of state.players.map((_, i) => i).sort(compare)) {
    const last = groups.at(-1);
    if (last && compare(last[0] as number, p) === 0) last.push(p);
    else groups.push([p]);
  }
  return groups;
}
