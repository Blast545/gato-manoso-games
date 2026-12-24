// The rules: which moves are legal and what they do. applyAction is the only
// way a position changes, and it never changes the one it is given.

import { turnedMouths } from './data';
import type { Creature, Tile } from './data';
import { freePlaces, homesFor, poolsOf } from './shore';
import { scoreShore, standings } from './scoring';
import { washAway } from './setup';
import type { Action, GameState, Player, Shore } from './types';

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, shore: { ...p.shore } })),
    tiles: [...s.tiles],
    creatures: [...s.creatures],
    stack: [...s.stack],
    bag: [...s.bag],
    log: [...s.log],
  };
}

export function current(s: GameState): Player {
  const player = s.players[s.chooser];
  if (!player) throw new Error('nobody to move');
  return player;
}

/** What it costs to take these two: a pearl for every tile that lies between them. */
export const costOf = (tile: number, creature: number): number =>
  creature <= tile ? tile - creature : creature - tile - 1;

/** The turns that make this tile look different. */
export function turnsOf(tile: Tile): number[] {
  const looks = [0, 1, 2, 3].map((turn) => turnedMouths(tile.mouths, turn));
  return looks.flatMap((mouths, turn) => (looks.indexOf(mouths) === turn ? [turn] : []));
}

export type Place = Extract<Action, { type: 'place' }>;

export function placements(shore: Shore, tile: Tile): Place[] {
  const turns = turnsOf(tile);
  return freePlaces(shore).flatMap((at) => turns.map((turn): Place => ({ type: 'place', at, turn })));
}

export function getLegalActions(s: GameState): Action[] {
  if (s.phase === 'over') return [];
  const { shore, pearls } = current(s);
  switch (s.phase) {
    case 'take':
      return [
        ...s.tiles.flatMap((_, tile) =>
          s.creatures.flatMap((__, creature): Action[] =>
            costOf(tile, creature) <= pearls ? [{ type: 'take', tile, creature }] : [],
          ),
        ),
        ...(pearls > 0 ? [{ type: 'wave' } as const] : []),
      ];
    case 'place':
      return s.tile ? placements(shore, s.tile) : [];
    case 'settle':
      return [
        ...(s.creature ? homesFor(shore, s.creature) : []).map((at): Action => ({ type: 'settle', at })),
        { type: 'release' },
      ];
    case 'end':
      return [{ type: 'endTurn' }];
  }
}

const same = (a: Action, b: Action): boolean =>
  JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(b, Object.keys(b).sort());

export function applyAction(state: GameState, action: Action): GameState {
  if (!getLegalActions(state).some((a) => same(a, action))) {
    throw new Error(`illegal in ${state.phase}: ${JSON.stringify(action)}`);
  }
  return applyLegal(state, action);
}

/** The shore with a tile laid on it, and the oysters whose pools this closes. */
export function withTile(shore: Shore, tile: Tile, { at, turn }: Place): { shore: Shore; pearls: number } {
  const next: Shore = {
    ...shore,
    [at]: { mouths: turnedMouths(tile.mouths, turn), oyster: tile.oyster, creature: null },
  };
  return { shore: next, pearls: closedOysters(next) - closedOysters(shore) };
}

/** A closed pool never opens again, so this only grows. */
const closedOysters = (shore: Shore): number =>
  poolsOf(shore)
    .filter((p) => p.open === 0)
    .reduce((n, p) => n + p.places.filter((k) => shore[k]?.oyster).length, 0);

export function withCreature(shore: Shore, creature: Creature, at: string): Shore {
  const cell = shore[at];
  if (!cell) throw new Error(`no tile at ${at}`);
  return { ...shore, [at]: { ...cell, creature } };
}

/** Apply a move already known to be legal. */
export function applyLegal(state: GameState, action: Action): GameState {
  const s = cloneState(state);
  const me = current(s);
  const say = (text: string): void => {
    s.log.push({ player: s.chooser, text });
  };
  switch (action.type) {
    case 'take': {
      const cost = costOf(action.tile, action.creature);
      s.tile = s.tiles.splice(action.tile, 1)[0] ?? null;
      s.creature = s.creatures.splice(action.creature, 1)[0] ?? null;
      me.pearls -= cost;
      s.phase = 'place';
      say(`took a tile and ${article(s.creature)}${cost > 0 ? ` for ${pearls(cost)}` : ''}`);
      break;
    }
    case 'wave': {
      const [tiles, creatures] = [s.tiles, s.creatures];
      me.pearls -= 1;
      [s.tiles, s.creatures] = [[], []];
      washAway(s, tiles, creatures);
      say('called a wave for a pearl');
      break;
    }
    case 'place': {
      if (!s.tile) throw new Error('nothing to lay');
      const laid = withTile(me.shore, s.tile, action);
      me.shore = laid.shore;
      me.pearls += laid.pearls;
      s.tile = null;
      s.phase = 'settle';
      if (laid.pearls > 0) say(`closed a pool and found ${pearls(laid.pearls)}`);
      break;
    }
    case 'settle':
      if (!s.creature) throw new Error('nothing to settle');
      me.shore = withCreature(me.shore, s.creature, action.at);
      s.creature = null;
      s.phase = 'end';
      break;
    case 'release':
      say(`let ${article(s.creature)} go`);
      s.released = s.creature;
      s.creature = null;
      s.phase = 'end';
      break;
    case 'endTurn':
      endTurn(s);
      break;
  }
  return s;
}

const pearls = (n: number): string => (n === 1 ? 'a pearl' : `${n} pearls`);
const article = (c: Creature | null): string =>
  c ? `${c === 'octopus' || c === 'anemone' ? 'an' : 'a'} ${c}` : 'nothing';

function endTurn(s: GameState): void {
  const back = s.released ? [s.released] : [];
  s.released = null;
  s.turn += 1;
  s.chooser = (s.chooser + 1) % s.players.length;
  if (s.chooser === s.first) {
    if (s.round === s.rounds) {
      s.bag.push(...back);
      s.phase = 'over';
      s.scores = standings(s);
      s.log.push({ player: null, text: 'The tide comes in' });
      return;
    }
    s.round += 1;
    s.log.push({ player: null, text: `Round ${s.round}` });
  }
  s.phase = 'take';
  // Alone, nobody else takes anything, so the sea takes what has lain there longest.
  const alone = s.players.length === 1;
  washAway(s, alone ? s.tiles.splice(0, 1) : [], [...back, ...(alone ? s.creatures.splice(0, 1) : [])]);
}

/** The points a move adds for the player on turn, for hints on the shore. */
export function gain(s: GameState, action: Action): number {
  const worth = (at: GameState): number => {
    const me = at.players[s.chooser];
    return me ? scoreShore(me.shore, at.tides, me.pearls).total : 0;
  };
  return worth(applyLegal(s, action)) - worth(s);
}
