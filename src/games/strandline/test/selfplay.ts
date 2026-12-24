// Plays whole games without a person: with random moves or with the bots.

import { chooseAction } from '../bots/heuristic';
import { applyAction, getLegalActions } from '../engine/actions';
import { CREATURES, CREATURES_EACH, HOMES, TILES_OUT, allTiles } from '../engine/data';
import { nextInt, seedRng } from '../engine/rng';
import { createInitialState } from '../engine/setup';
import { neighbors, zoneOf } from '../engine/shore';
import type { Action, GameConfig, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';

export const configFor = (players: number, seed: number): GameConfig => ({
  seed,
  players: Array.from({ length: players }, (_, i) => ({ name: `P${i + 1}`, controller: 'bot' })),
});

export type Chooser = (state: GameState) => Action;

export function randomChooser(seed: number): Chooser {
  let rng = seedRng(seed ^ 0x5bd1e995);
  return (state) => {
    const actions = getLegalActions(state);
    const [i, next] = nextInt(rng, actions.length);
    rng = next;
    return actions[i] as Action;
  };
}

export const botChooser: Chooser = (state) => chooseAction(getVisibleState(state));

/** What must be true of every position. */
export function checkInvariants(s: GameState): void {
  const fail = (what: string): never => {
    throw new Error(`turn ${s.turn}, ${s.phase}: ${what}`);
  };
  const cells = s.players.flatMap((p) => Object.values(p.shore));
  const tiles = cells.length - s.players.length + s.tiles.length + s.stack.length + (s.tile ? 1 : 0);
  if (tiles !== allTiles().length) fail('tiles went missing');
  for (const c of CREATURES) {
    const all = [...cells.map((cell) => cell.creature), ...s.creatures, ...s.bag, s.creature, s.released];
    if (all.filter((x) => x === c).length !== CREATURES_EACH) fail(`${c} went missing`);
  }
  for (const { shore, pearls } of s.players) {
    if (pearls < 0) fail('pearls are owed');
    const keys = Object.keys(shore);
    if (keys.length > 1 && keys.some((k) => !neighbors(k).some((n) => shore[n]))) fail('a tile is alone');
    if (keys.some((k) => shore[k]?.creature && !HOMES[shore[k].creature].includes(zoneOf(k)))) fail('a creature is not at home');
  }
  if (s.phase === 'take' && (s.tiles.length !== TILES_OUT || s.creatures.length !== TILES_OUT + 1)) {
    fail('the strandline has gaps');
  }
}

export function playGame(players: number, seed: number, choose: Chooser): { state: GameState; actions: Action[] } {
  let state = createInitialState(configFor(players, seed), seed);
  const actions: Action[] = [];
  checkInvariants(state);
  while (state.phase !== 'over') {
    if (actions.length > 1000) throw new Error('the game does not end');
    const action = choose(state);
    actions.push(action);
    state = applyAction(state, action);
    checkInvariants(state);
  }
  return { state, actions };
}
