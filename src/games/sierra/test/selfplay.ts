// Plays whole games without a person: with random moves or with the bots.

import { applyAction, getLegalActions } from '../engine/actions';
import { ANIMALS, ANIMALS_EACH, LOTS, SHAPES } from '../engine/data';
import { neighbors } from '../engine/hex';
import { nextInt, seedRng } from 'gato-manoso-template/rng';
import { groups } from '../engine/scoring';
import { createInitialState } from '../engine/setup';
import type { Action, GameConfig, GameState } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from '../bots/heuristic';

export const configFor = (players: number, seed: number, pieces: GameConfig['pieces'] = 'triangles'): GameConfig => ({
  seed,
  pieces,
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
  const cells = s.players.flatMap((p) => Object.values(p.land));
  const shape = s.lots[0]?.piece.shape ?? 'row';
  const size = SHAPES[shape].length;
  const pieces = shape === 'pair' ? 80 : 60;
  const laid = s.players.reduce((n, p) => n + Object.keys(p.land).length - 6, 0) / size;
  if (laid + s.lots.length + s.stack.length + (s.piece ? 1 : 0) !== pieces) fail('land went missing');
  for (const animal of ANIMALS) {
    const all = [...cells.map((c) => c.animal), ...s.lots.flatMap((l) => l.animals), ...s.bag, ...s.animals, ...s.released];
    if (all.filter((a) => a === animal).length !== ANIMALS_EACH) fail(`${animal}s went missing`);
  }
  if (cells.some((c) => c.animal && !c.homes.includes(c.animal))) fail('an animal is not at home');
  if (s.players.some((p) => groups(Object.keys(p.land), neighbors).length !== 1)) fail('land is split');
  if (s.players.some((p) => p.fireflies < 0)) fail('fireflies are owed');
  if (s.phase === 'take' && s.lots.length !== LOTS) fail('the trail has gaps');
}

export function playGame(
  players: number,
  seed: number,
  choose: Chooser,
  pieces: GameConfig['pieces'] = 'triangles',
): { state: GameState; actions: Action[] } {
  let state = createInitialState(configFor(players, seed, pieces), seed);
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
