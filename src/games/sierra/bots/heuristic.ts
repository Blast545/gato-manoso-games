// Chooses a move by its points and by what it makes possible later. Taking
// land is judged by the best way to use it, first the piece and then its animals.

import { applyLegal, crowds, current, getLegalActions, homesFor, placements, withAnimal, withPiece } from '../engine/actions';
import type { Place } from '../engine/actions';
import { ANIMALS, HABITATS } from '../engine/data';
import type { Animal, Habitat, Piece } from '../engine/data';
import { neighbors } from '../engine/hex';
import { rivalsOf, scoreLand } from '../engine/scoring';
import type { Goals, Rivals } from '../engine/scoring';
import type { Action, GameState, Land } from '../engine/types';

/** What a firefly is worth at the start, on top of its points at the end. */
const SPENDING = 0.9;
/** With fireflies to spare, animals that bring less than this are exchanged. */
const MEAGER = 2.5;
/** A free home that some animal could still use well. */
const ROOM = 0.35;
/** A side where an area can still grow. */
const GROWTH = 0.12;
/** Ways to lay a piece that are also tried with the animals. */
const WIDTH = 6;

interface Outlook {
  goals: Goals;
  rivals: Rivals;
  /** From 1 at the start to 0 in the last round. */
  future: number;
  /** The value of a firefly now. */
  firefly: number;
}

function outlook(s: GameState): Outlook {
  const future = 1 - s.round / s.rounds;
  const firefly = (s.edition === 1 ? 0.5 : 1) + SPENDING * future;
  return { goals: s.goals, rivals: rivalsOf(s, s.chooser), future, firefly };
}

function worth(land: Land, fireflies: number, { goals, rivals, future, firefly }: Outlook): number {
  const { total } = scoreLand(land, goals, 0, rivals);
  let value = total + fireflies * firefly;
  if (future === 0) return value;
  const open = new Map<Habitat, number>(HABITATS.map((h) => [h, 0]));
  const room = new Map<Animal, number>(ANIMALS.map((a) => [a, 0]));
  for (const [key, cell] of Object.entries(land)) {
    if (!cell.habitat) continue;
    if (!cell.animal) {
      for (const a of cell.homes) room.set(a, (room.get(a) ?? 0) + (cell.den === a ? 1.5 : 1));
    }
    const sides = neighbors(key).filter((n) => !land[n]).length;
    open.set(cell.habitat, (open.get(cell.habitat) ?? 0) + sides);
  }
  // The second free home for a kind matters less than the first.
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
  const homes: Settle[] = homesFor(land, animal).map((at) => ({ type: 'settle', at, animal }));
  return best<Settle>([{ type: 'release', animal }, ...homes], (a) =>
    a.type === 'release'
      ? worth(land, fireflies, view)
      : worth(withAnimal(land, animal, a.at), fireflies + (land[a.at]?.den === animal ? 1 : 0), view),
  ) as { item: Settle; value: number };
}

/** What the land is worth once these animals are settled, one after the other. */
function settledWorth(land: Land, animals: readonly Animal[], fireflies: number, view: Outlook): number {
  const [animal, ...rest] = animals;
  if (!animal) return worth(land, fireflies, view);
  const { item, value } = bestHome(land, animal, fireflies, view);
  if (rest.length === 0) return value;
  if (item.type === 'release') return settledWorth(land, rest, fireflies, view);
  const den = land[item.at]?.den === animal;
  return settledWorth(withAnimal(land, animal, item.at), rest, fireflies + (den ? 1 : 0), view);
}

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
      const places = s.lots.map(({ piece }) =>
        goodPlaces(land, piece, placements(land, piece.shape), view).map((a) => withPiece(land, piece, a)),
      );
      // The same animals waiting twice need to be looked at only once.
      const seen = new Map<string, number>();
      const top = best(legal, (a) => {
        if (a.type !== 'take') return -Infinity;
        const [from, other] = [s.lots[a.piece], s.lots[a.animal]];
        if (!from || !other) return -Infinity;
        const key = `${a.piece} ${[...other.animals].sort().join()}`;
        let value = seen.get(key);
        if (value === undefined) {
          value = Math.max(...(places[a.piece] ?? []).map((l) => settledWorth(l, other.animals, 0, view)));
          seen.set(key, value);
        }
        const left = fireflies + from.fireflies - (a.piece === a.animal ? 0 : 1);
        return value + left * view.firefly;
      });
      choice = top?.item;
      if (choice?.type === 'take' && s.edition === 2) choice = otherAnimals(s, choice, places, view) ?? choice;
      break;
    }
    case 'place': {
      const { piece, animals } = s;
      if (!piece) break;
      choice = best(goodPlaces(land, piece, placements(land, piece.shape), view), (a) =>
        settledWorth(withPiece(land, piece, a), animals, fireflies, view),
      )?.item;
      break;
    }
    case 'settle':
      // With two in hand, settle first the one that leaves more for the other.
      choice = best(
        [...new Set(s.animals)].map((animal) => bestHome(land, animal, fireflies, view).item),
        (a) => {
          const after = current(applyLegal(s, a));
          const rest = s.animals.filter((_, i) => i !== s.animals.indexOf(a.animal ?? 'puma'));
          return settledWorth(after.land, rest, after.fireflies, view);
        },
      )?.item;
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

/** Whether to have other animals on the trail before taking what looks best now. */
function otherAnimals(
  s: GameState,
  { piece, animal }: Extract<Action, { type: 'take' }>,
  places: readonly Land[][],
  view: Outlook,
): Action | null {
  const wanted = s.lots[animal]?.animals ?? [];
  // A crowd that is not wanted can only make way for something better.
  const crowd = crowds(s).find((a) => !wanted.includes(a));
  if (crowd && !s.moved) return { type: 'disperse', animal: crowd };
  if (current(s).fireflies < 2 || view.future === 0) return null;
  const lands = places[piece] ?? [];
  const value = (animals: readonly Animal[]): number =>
    Math.max(...lands.map((l) => settledWorth(l, animals, 0, view)));
  return value(wanted) - value([]) < MEAGER ? { type: 'renew', lots: s.lots.map((_, i) => i) } : null;
}

function isWorthwhile(s: GameState, a: Action, view: Outlook): boolean {
  const [before, after] = [current(s), current(applyLegal(s, a))];
  return worth(after.land, after.fireflies, view) > worth(before.land, before.fireflies, view) + 0.01;
}

