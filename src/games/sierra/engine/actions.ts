// The rules: which moves are legal and what they do. applyAction is the only
// way a position changes, and it never changes the one it is given.

import { ROUNDS, livesIn } from './data';
import type { Animal, Piece } from './data';
import { hexOf, keyOf, neighbor, neighbors } from './hex';
import { scoreLand } from './scoring';
import { refill, shuffleBag } from './setup';
import type { Action, GameState, Land, Player } from './types';

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, land: { ...p.land } })),
    lots: s.lots.map((l) => ({ ...l })),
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

/** Empty cells that touch the land, or that a piece could reach across from one that does. */
export function shoreline(land: Land): string[] {
  return [...new Set(Object.keys(land).flatMap((k) => neighbors(k)))].filter((k) => !land[k]);
}

type Place = Extract<Action, { type: 'place' }>;

const fits = (land: Land, a: Place): boolean => {
  const first = keyOf(a);
  const second = keyOf(neighbor(a, a.turn));
  if (land[first] || land[second]) return false;
  return [...neighbors(first), ...neighbors(second)].some((k) => land[k]);
};

export function placements(land: Land): Place[] {
  const shore = shoreline(land);
  const reach = new Set([...shore, ...shore.flatMap((k) => neighbors(k))]);
  return [...reach]
    .flatMap((k) => [0, 1, 2, 3, 4, 5].map((turn): Place => ({ type: 'place', ...hexOf(k), turn })))
    .filter((a) => fits(land, a));
}

/** Free cells where this animal can live. */
export function homesFor(land: Land, animal: Animal): string[] {
  return Object.keys(land).filter((k) => {
    const cell = land[k];
    return cell && !cell.animal && livesIn(animal, cell.habitat);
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
      return placements(land);
    case 'settle':
      return [
        ...(s.animal ? homesFor(land, s.animal).map((at): Action => ({ type: 'settle', at })) : []),
        { type: 'release' },
      ];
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

function isLegal(s: GameState, a: Action): boolean {
  if (s.phase === 'over') return false;
  // Laying land has hundreds of possibilities, so this one is checked directly.
  if (a.type === 'place') return s.phase === 'place' && fits(current(s).land, a);
  const key = JSON.stringify(a, Object.keys(a).sort());
  return getLegalActions(s).some((b) => JSON.stringify(b, Object.keys(b).sort()) === key);
}

export function applyAction(state: GameState, action: Action): GameState {
  if (!isLegal(state, action)) throw new Error(`illegal in ${state.phase}: ${JSON.stringify(action)}`);
  return applyLegal(state, action);
}

/** The land with a piece laid on it. */
export function withPiece(land: Land, piece: Piece, a: Omit<Place, 'type'>): Land {
  return {
    ...land,
    [keyOf(a)]: { ...piece[0], animal: null },
    [keyOf(neighbor(a, a.turn))]: { ...piece[1], animal: null },
  };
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
      if (!from || !other) throw new Error('no such pair');
      s.piece = from.piece;
      s.animal = other.animal;
      if (from !== other) {
        me.fireflies -= 1;
        other.animal = from.animal;
      }
      me.fireflies += from.fireflies;
      s.lots.splice(action.piece, 1);
      s.phase = 'place';
      const [a, b] = s.piece;
      say(
        `took ${a.habitat === b.habitat ? `a double ${a.habitat}` : `${a.habitat} and ${b.habitat}`} with a ${s.animal}`,
      );
      break;
    }
    case 'place':
      if (!s.piece) throw new Error('nothing to lay');
      me.land = withPiece(me.land, s.piece, action);
      s.piece = null;
      s.phase = 'settle';
      break;
    case 'settle': {
      const cell = me.land[action.at];
      if (!cell || !s.animal) throw new Error('nothing to settle');
      const den = cell.den === s.animal;
      me.land = withAnimal(me.land, s.animal, action.at);
      if (den) {
        me.land[action.at] = { ...cell, animal: s.animal, den: null };
        me.fireflies += 1;
        say(`found a den for the ${s.animal} and gained a firefly`);
      }
      s.animal = null;
      s.phase = 'end';
      break;
    }
    case 'release':
      say(`let the ${s.animal} go`);
      s.released = s.animal;
      s.animal = null;
      s.phase = 'end';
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

function endTurn(s: GameState): void {
  if (s.released) {
    s.bag.push(s.released);
    shuffleBag(s);
  }
  s.released = null;
  s.moved = false;
  s.turn += 1;
  s.chooser = (s.chooser + 1) % s.players.length;
  if (s.chooser === s.first) {
    if (s.round === ROUNDS) {
      s.phase = 'over';
      s.scores = s.players.map((p) => scoreLand(p.land, s.goals, p.fireflies));
      s.log.push({ player: null, text: 'The sierra is settled' });
      return;
    }
    s.round += 1;
    s.log.push({ player: null, text: `Round ${s.round}` });
  }
  s.phase = 'take';
  // A firefly joins the pair that has waited longest, unless it has one. Alone, nobody else moves
  // the trail along, so a pair that has one leaves instead.
  const front = s.lots[0];
  if (front && s.players.length === 1 && front.fireflies > 0) {
    s.lots.shift();
    s.stack.unshift(front.piece);
    s.bag.push(front.animal);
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
