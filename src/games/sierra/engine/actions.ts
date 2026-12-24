// The rules: which moves are legal and what they do. applyAction is the only
// way a position changes, and it never changes the one it is given.

import { SHAPES } from './data';
import type { Animal, Piece, Shape } from './data';
import { hexOf, keyOf, neighbors, rotated } from './hex';
import { scoreLand } from './scoring';
import { refill, shuffleBag } from './setup';
import type { Action, GameState, Land, Player } from './types';

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, land: { ...p.land } })),
    lots: s.lots.map((l) => ({ ...l })),
    animals: [...s.animals],
    released: [...s.released],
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

/** Empty cells that touch the land. */
export function shoreline(land: Land): string[] {
  return [...new Set(Object.keys(land).flatMap((k) => neighbors(k)))].filter((k) => !land[k]);
}

export type Place = Extract<Action, { type: 'place' }>;

/** The cells a piece covers, in the order of its tiles. */
export function cellsOf(shape: Shape, a: Omit<Place, 'type'>): string[] {
  return SHAPES[shape].map((offset) => {
    const { q, r } = rotated(offset, a.turn);
    return keyOf({ q: a.q + q, r: a.r + r });
  });
}

const fits = (land: Land, shape: Shape, a: Place): boolean => {
  const cells = cellsOf(shape, a);
  return !cells.some((k) => land[k]) && cells.some((k) => neighbors(k).some((n) => land[n]));
};

/** Every way to lay a piece of this shape. */
export function placements(land: Land, shape: Shape): Place[] {
  const found = new Map<string, Place>();
  const shore = shoreline(land).map(hexOf);
  for (const turn of [0, 1, 2, 3, 4, 5]) {
    for (const offset of SHAPES[shape]) {
      const { q, r } = rotated(offset, turn);
      for (const cell of shore) {
        // Hang the piece on the shore by each of its hexagons in turn.
        const a: Place = { type: 'place', q: cell.q - q, r: cell.r - r, turn };
        const key = `${a.q},${a.r},${turn}`;
        if (!found.has(key) && !cellsOf(shape, a).some((k) => land[k])) found.set(key, a);
      }
    }
  }
  return [...found.values()];
}

/** Free cells with this animal's picture. */
export function homesFor(land: Land, animal: Animal): string[] {
  return Object.keys(land).filter((k) => {
    const cell = land[k];
    return cell && !cell.animal && cell.homes.includes(animal);
  });
}

export function getLegalActions(s: GameState): Action[] {
  if (s.phase === 'over') return [];
  const { land, fireflies } = current(s);
  switch (s.phase) {
    case 'take':
      return s.lots.flatMap((_, piece) =>
        s.lots.flatMap((__, animal): Action[] =>
          piece === animal || fireflies > 0 ? [{ type: 'take', piece, animal }] : [],
        ),
      );
    case 'place':
      return s.piece ? placements(land, s.piece.shape) : [];
    case 'settle':
      return [...new Set(s.animals)].flatMap((animal): Action[] => [
        ...homesFor(land, animal).map((at): Action => ({ type: 'settle', at, animal })),
        { type: 'release', animal },
      ]);
    case 'end':
      return [
        ...(s.moved || fireflies === 0
          ? []
          : Object.keys(land).flatMap((from) => {
              const animal = land[from]?.animal;
              return animal ? homesFor(land, animal).map((to): Action => ({ type: 'move', from, to })) : [];
            })),
        { type: 'endTurn' },
      ];
  }
}

/** Moves saved by older versions do not say which animal they are about. */
function complete(s: GameState, a: Action): Action {
  const [animal] = s.animals;
  return (a.type === 'settle' || a.type === 'release') && !a.animal && animal ? { ...a, animal } : a;
}

function isLegal(s: GameState, a: Action): boolean {
  if (s.phase === 'over') return false;
  // Laying land has hundreds of possibilities, so this one is checked directly.
  if (a.type === 'place') return s.phase === 'place' && s.piece !== null && fits(current(s).land, s.piece.shape, a);
  const key = JSON.stringify(a, Object.keys(a).sort());
  return getLegalActions(s).some((b) => JSON.stringify(b, Object.keys(b).sort()) === key);
}

export function applyAction(state: GameState, given: Action): GameState {
  const action = complete(state, given);
  if (!isLegal(state, action)) throw new Error(`illegal in ${state.phase}: ${JSON.stringify(action)}`);
  return applyLegal(state, action);
}

/** The land with a piece laid on it. */
export function withPiece(land: Land, piece: Piece, a: Omit<Place, 'type'>): Land {
  const next = { ...land };
  cellsOf(piece.shape, a).forEach((key, i) => {
    const tile = piece.tiles[i];
    if (tile) next[key] = { ...tile, animal: null };
  });
  return next;
}

export function withAnimal(land: Land, animal: Animal | null, at: string): Land {
  const cell = land[at];
  if (!cell) throw new Error(`no land at ${at}`);
  return { ...land, [at]: { ...cell, animal } };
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
      const [from, other] = [s.lots[action.piece], s.lots[action.animal]];
      if (!from || !other) throw new Error('no such lot');
      s.piece = from.piece;
      s.animals = other.animals;
      if (from !== other) {
        me.fireflies -= 1;
        other.animals = from.animals;
      }
      me.fireflies += from.fireflies;
      s.lots.splice(action.piece, 1);
      s.phase = 'place';
      const habitats = [...new Set(s.piece.tiles.map((t) => t.habitat))];
      say(`took ${listed(habitats)} with ${company(s.animals)}`);
      break;
    }
    case 'place':
      if (!s.piece) throw new Error('nothing to lay');
      me.land = withPiece(me.land, s.piece, action);
      s.piece = null;
      s.phase = 'settle';
      break;
    case 'settle': {
      const { animal } = action;
      const cell = me.land[action.at];
      if (!cell || !animal) throw new Error('nothing to settle');
      const den = cell.den === animal;
      me.land = { ...me.land, [action.at]: { ...cell, animal, den: den ? null : cell.den } };
      if (den) {
        me.fireflies += 1;
        say(`found a den for the ${animal} and gained a firefly`);
      }
      handled(s, animal);
      break;
    }
    case 'release':
      if (!action.animal) throw new Error('nothing to let go');
      say(`let the ${action.animal} go`);
      s.released.push(action.animal);
      handled(s, action.animal);
      break;
    case 'move': {
      const animal = me.land[action.from]?.animal;
      if (!animal) throw new Error('nothing to move');
      me.land = withAnimal(withAnimal(me.land, null, action.from), animal, action.to);
      me.fireflies -= 1;
      s.moved = true;
      say(`moved a ${animal} for a firefly`);
      break;
    }
    case 'endTurn':
      endTurn(s);
      break;
  }
  return s;
}

const listed = (names: readonly string[]): string =>
  [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' and ');

const company = (animals: readonly Animal[]): string => {
  const [a, b] = animals;
  return a && a === b ? `two ${a}s` : listed(animals.map((name) => `a ${name}`));
};

/** This animal is no longer in hand. */
function handled(s: GameState, animal: Animal): void {
  s.animals.splice(s.animals.indexOf(animal), 1);
  if (s.animals.length === 0) s.phase = 'end';
}

function endTurn(s: GameState): void {
  if (s.released.length > 0) {
    s.bag.push(...s.released);
    shuffleBag(s);
  }
  s.released = [];
  s.moved = false;
  s.turn += 1;
  s.chooser = (s.chooser + 1) % s.players.length;
  if (s.chooser === s.first) {
    if (s.round === s.rounds) {
      s.phase = 'over';
      s.scores = s.players.map((p) => scoreLand(p.land, s.goals, p.fireflies));
      s.log.push({ player: null, text: 'The sierra is settled' });
      return;
    }
    s.round += 1;
    s.log.push({ player: null, text: `Round ${s.round}` });
  }
  s.phase = 'take';
  // A firefly joins the lot that has waited longest, unless it has one. Alone, nobody else moves
  // the trail along, so a lot that has one leaves instead.
  const front = s.lots[0];
  if (front && s.players.length === 1 && front.fireflies > 0) {
    s.lots.shift();
    s.stack.unshift(front.piece);
    s.bag.push(...front.animals);
    shuffleBag(s);
  } else if (front) {
    front.fireflies = 1;
  }
  refill(s);
}

/** The points a move adds to the land of the player on turn, for hints on the map. */
export function gain(s: GameState, action: Action): number {
  const worth = (at: GameState): number =>
    scoreLand(at.players[s.chooser]?.land ?? {}, s.goals, 0).total;
  return worth(applyLegal(s, action)) - worth(s);
}
