// Chooses a move by its points and by what it makes possible later. Taking a
// pair is judged by the best way to use it, land first and then the animal.

import { applyLegal, current, getLegalActions, homesFor, placements, withAnimal, withPiece } from '../engine/actions';
import { HABITATS, ROUNDS } from '../engine/data';
import type { Animal, Habitat, Piece } from '../engine/data';
import { neighbors } from '../engine/hex';
import { scoreLand } from '../engine/scoring';
import type { Goals } from '../engine/scoring';
import type { Action, GameState, Land } from '../engine/types';

/** What a firefly is worth while there are turns left to spend it in. */
const FIREFLY = 1.4;
/** A free hex that some animal could still use well. */
const ROOM = 0.35;
/** A side where an area can still grow. */
const GROWTH = 0.12;
/** Ways to lay a piece that are also tried with the animal. */
const WIDTH = 8;

interface Outlook {
  goals: Goals;
  /** From 1 at the start to 0 in the last round. */
  future: number;
}

const outlook = (s: GameState): Outlook => ({ goals: s.goals, future: 1 - s.round / ROUNDS });

function worth(land: Land, fireflies: number, { goals, future }: Outlook): number {
  const { total } = scoreLand(land, goals, 0);
  let value = total + fireflies * (0.5 + (FIREFLY - 0.5) * future);
  if (future === 0) return value;
  const open = new Map<Habitat, number>(HABITATS.map((h) => [h, 0]));
  const room = new Map<Habitat, number>(HABITATS.map((h) => [h, 0]));
  for (const [key, cell] of Object.entries(land)) {
    if (!cell.habitat) continue;
    if (!cell.animal) room.set(cell.habitat, (room.get(cell.habitat) ?? 0) + (cell.den ? 1.5 : 1));
    const sides = neighbors(key).filter((n) => !land[n]).length;
    open.set(cell.habitat, (open.get(cell.habitat) ?? 0) + sides);
  }
  // The second free hex of a kind matters less than the first.
  for (const n of room.values()) value += future * ROOM * Math.sqrt(n) * 2;
  for (const n of open.values()) value += future * GROWTH * Math.min(n, 8);
  return value;
}

const best = <T>(items: readonly T[], value: (item: T) => number): { item: T; value: number } | null => {
  let top: { item: T; value: number } | null = null;
  for (const item of items) {
    const v = value(item);
    if (!top || v > top.value) top = { item, value: v };
  }
  return top;
};

type Settle = Extract<Action, { type: 'settle' | 'release' }>;

function bestHome(land: Land, animal: Animal, fireflies: number, view: Outlook): { item: Settle; value: number } {
  const homes: Settle[] = homesFor(land, animal).map((at) => ({ type: 'settle', at }));
  return best<Settle>([{ type: 'release' }, ...homes], (a) =>
    a.type === 'release'
      ? worth(land, fireflies, view)
      : worth(withAnimal(land, animal, a.at), fireflies + (land[a.at]?.den === animal ? 1 : 0), view),
  ) as { item: Settle; value: number };
}

type Place = ReturnType<typeof placements>[number];

/** The most promising ways to lay a piece, without looking at the animal. */
function goodPlaces(land: Land, piece: Piece, options: readonly Place[], view: Outlook): Place[] {
  return options
    .map((a) => ({ a, value: worth(withPiece(land, piece, a), 0, view) }))
    .sort((x, y) => y.value - x.value)
    .slice(0, WIDTH)
    .map((x) => x.a);
}

export function chooseAction(s: GameState): Action {
  const { land, fireflies } = current(s);
  const view = outlook(s);
  const legal = getLegalActions(s);
  let choice: Action | undefined;
  switch (s.phase) {
    case 'take': {
      const options = placements(land);
      const places = s.lots.map((lot) =>
        goodPlaces(land, lot.piece, options, view).map((a) => withPiece(land, lot.piece, a)),
      );
      // The same animal waiting twice needs to be looked at only once.
      const seen = new Map<string, number>();
      choice = best(legal, (a) => {
        if (a.type !== 'take') return -Infinity;
        const [from, other] = [s.lots[a.piece], s.lots[a.animal]];
        if (!from || !other) return -Infinity;
        const key = `${a.piece} ${other.animal}`;
        let value = seen.get(key);
        if (value === undefined) {
          value = Math.max(...(places[a.piece] ?? []).map((l) => bestHome(l, other.animal, 0, view).value));
          seen.set(key, value);
        }
        const left = fireflies + from.fireflies - (a.piece === a.animal ? 0 : 1);
        return value + left * (0.5 + (FIREFLY - 0.5) * view.future);
      })?.item;
      break;
    }
    case 'place': {
      const { piece, animal } = s;
      if (!piece || !animal) break;
      choice = best(goodPlaces(land, piece, placements(land), view), (a) =>
        bestHome(withPiece(land, piece, a), animal, fireflies, view).value,
      )?.item;
      break;
    }
    case 'settle':
      if (s.animal) choice = bestHome(land, s.animal, fireflies, view).item;
      break;
    case 'end':
      choice = best(legal, (a) => {
        const after = a.type === 'move' ? applyLegal(s, a).players[s.chooser] : current(s);
        return after ? worth(after.land, after.fireflies, view) : -Infinity;
      })?.item;
      // A move that gains nothing is not worth a firefly; the best list starts with moves.
      if (choice?.type === 'move' && !isWorthwhile(s, choice, view)) choice = { type: 'endTurn' };
      break;
  }
  const fallback = legal[0];
  if (!choice && !fallback) throw new Error('no legal action');
  return choice ?? (fallback as Action);
}

function isWorthwhile(s: GameState, a: Action, view: Outlook): boolean {
  const [before, after] = [current(s), current(applyLegal(s, a))];
  return worth(after.land, after.fireflies, view) > worth(before.land, before.fireflies, view) + 0.01;
}

