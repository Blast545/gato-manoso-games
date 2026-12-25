// The position before a parcel is chosen, and opening the chosen one.

import { CREW, TOOL_IDS, copiesOf } from './data';
import type { Parcel, ToolId } from './data';
import { nextInt, seedRng, shuffled } from 'gato-manoso-template/rng';
import type { Box, Cog, GameConfig, GameState } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

/** Who picks the parcel and starts: the first person at the table. */
export function captain(config: GameConfig): number {
  return Math.max(0, config.players.findIndex((p) => p.controller === 'human'));
}

export function createInitialState(config: GameConfig, seed: number): GameState {
  const n = config.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`cannot play with ${n} players`);
  return {
    config,
    rng: seedRng(seed),
    phase: 'choose',
    chooser: captain(config),
    parcel: null,
    copies: [],
    boxes: [],
    crew: [],
    shelf: [],
    coming: [],
    clock: 0,
    clockMax: 0,
    turns: 0,
    held: [],
    weighings: [],
    touchy: [],
    seals: [],
    finished: [],
    oiled: false,
    misses: 0,
    won: false,
    last: null,
    log: [{ player: null, text: 'The night shift begins' }],
  };
}

/** Fills in `s`, a position of its own, with a freshly dealt parcel. */
export function openParcel(s: GameState, parcel: Parcel): void {
  const players = s.config.players.length;
  const mix = <T>(items: readonly T[]): T[] => {
    const [out, rng] = shuffled(items, s.rng);
    s.rng = rng;
    return out;
  };
  const { top } = parcel;
  s.parcel = parcel.id;
  s.copies = copiesOf(top);
  const pile = mix(s.copies.flatMap((count, n) => Array.from({ length: count }, () => n)));
  const count = players === 2 ? 4 : players;
  s.boxes = Array.from({ length: count }, (_, b): Box => {
    const numbers = pile.filter((_, i) => i % count === b).sort((x, y) => x - y);
    let flipped = false;
    if (parcel.flips) {
      const [side, rng] = nextInt(s.rng, 2);
      s.rng = rng;
      flipped = side === 1;
    }
    if (flipped) numbers.reverse();
    return {
      owner: b % players,
      cogs: numbers.map((n): Cog => ({ n, stopped: false, inked: false, lo: 1, hi: top, not: [] })),
      ties: numbers.slice(1).map(() => null),
      flipped,
      counted: s.copies.map(() => null),
    };
  });
  for (const cog of mix(s.boxes.flatMap((b) => b.cogs)).slice(0, parcel.inked ?? 0)) cog.inked = true;

  const useful = TOOL_IDS.filter((t) => !(parcel.noTies && t === 'twine'));
  s.crew = mix(useful).slice(0, players).map((tool) => ({ tool, used: false }));
  // Two of the same kind at most.
  const tools: ToolId[] = mix([...useful, ...useful]);
  s.shelf = tools.slice(0, parcel.shelf);
  s.coming = tools.slice(parcel.shelf, parcel.shelf + parcel.coming);

  const special = mix(s.copies.map((_, n) => n).slice(1));
  s.seals = (parcel.seals ?? []).map((after) => ({ n: special.pop() ?? 1, after }));
  s.touchy = special.slice(0, parcel.touchy ?? 0).sort((a, b) => a - b);
  s.held = s.config.players.map(() => s.copies.map(() => 0));
  s.clockMax = parcel.minutes[players - 2] ?? 9;
  s.clock = s.clockMax;
  s.phase = parcel.noTies ? 'turn' : 'tie';
  s.log.push({ player: null, text: `“${parcel.title}”` });
  s.crew.forEach(({ tool }, player) =>
    s.log.push({ player, text: `took the shift of ${CREW[tool].name}, who ${CREW[tool].job}` }),
  );
}
