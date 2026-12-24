// What must hold in every position of every game.

import { CURIOS, FIGUREHEADS, LAST_ROUND, SPARE_LANTERNS, WRECKERS } from '../engine/data';
import type { GameState } from '../engine/types';

const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`invariant: ${what}`);
};

const same = (ids: string[], cards: readonly { id: string }[]): boolean =>
  ids.sort().join() === cards.map((c) => c.id).sort().join();

export function checkInvariants(s: GameState): void {
  const { players } = s;
  const onTables = players.flatMap((p) => p.table);
  const curio = new Set(CURIOS.map((c) => c.id));
  const figurehead = new Set(FIGUREHEADS.map((c) => c.id));
  check(
    same(
      [
        ...s.unused,
        ...players.flatMap((p) => [...p.packet, ...p.hand, ...p.satchel, ...p.scrap]),
        ...onTables.filter((id) => curio.has(id)),
      ],
      CURIOS,
    ),
    'every curio is somewhere, once',
  );
  check(
    same([...s.figureheads, ...s.figureheadDeck, ...onTables.filter((id) => figurehead.has(id))], FIGUREHEADS),
    'every figurehead is somewhere, once',
  );
  const wreckers = [...s.unusedWreckers, ...players.flatMap((p) => [...p.offers, ...(p.wrecker ? [p.wrecker] : [])])];
  check(same(wreckers, WRECKERS), 'every wrecker is somewhere, once');
  const lanterns = [...s.jetty, ...players.flatMap((p) => p.lantern ?? [])];
  check(lanterns.length === players.length + SPARE_LANTERNS, 'lanterns are neither made nor lost');
  check(new Set(lanterns).size === lanterns.length, 'each lantern is unique');
  for (const p of players) {
    check(Object.values(p.purse).every((n) => Number.isInteger(n) && n >= 0), 'no debts');
  }
  check(new Set(s.tired).size === s.tired.length, 'a card is tired once');
  for (const id of Object.keys(s.lamps)) {
    check([...onTables, ...players.map((p) => p.wrecker)].includes(id), 'lamps burn on cards in play');
  }
  for (const id of Object.keys(s.stowed)) check(onTables.includes(id), 'essences wait on cards in play');
  if (s.storm) check(s.storm.waiting[0] === s.chooser, 'whom the storm reached is to answer');
  check(s.round <= LAST_ROUND, 'the sea comes back');
  if (s.phase === 'play') check(players[s.chooser]?.retired === false, 'the player to move is out');
}
