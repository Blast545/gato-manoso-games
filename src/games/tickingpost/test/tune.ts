// Finds the minutes for each parcel in engine/data.ts: the shortest clock with
// which the bots, joined by one teammate who guesses rather than counts, win
// about as often as that parcel should be won.
//   npx vite-node src/games/tickingpost/test/tune.ts 4 0     (players, every other parcel from 0 or 1)

import { PARCELS } from '../engine/data';
import { getLegalActions } from '../engine/actions';
import { deduce } from '../engine/deduce';
import { nextInt, seedRng } from 'gato-manoso-template/rng';
import { getVisibleState } from '../engine/visibility';
import { botChooser, playGame } from './selfplay';
import type { Chooser } from './selfplay';

const GAMES = 60;

/** Seat 0 misjudges every chance by up to 30 points; the others play like bots. */
function withGuesser(seed: number): Chooser {
  let rng = seedRng(seed);
  const noise = (): number => {
    const [n, next] = nextInt(rng, 600);
    rng = next;
    return n / 1000 - 0.3;
  };
  return (state) => {
    const usual = botChooser(state);
    if (state.chooser !== 0 || usual.type !== 'call') return usual;
    const { odds } = deduce(getVisibleState(state, 0), 0);
    const calls = getLegalActions(state).flatMap((a) =>
      a.type === 'call' ? [{ a, felt: (odds[a.box]?.[a.at]?.[a.n] ?? 0) + noise() }] : [],
    );
    return calls.reduce((x, y) => (y.felt > x.felt ? y : x)).a;
  };
}

const [players = 4, half = 0] = process.argv.slice(-2).map(Number);
PARCELS.forEach(({ id }, i) => {
  if (i % 2 !== half) return;
  // From 90% for the first parcel down to 50% for the last.
  const target = 0.9 - (0.4 * i) / (PARCELS.length - 1);
  for (let minutes = 5; ; minutes++) {
    let won = 0;
    for (let seed = 1; seed <= GAMES; seed++) {
      if (playGame(players, id, seed, withGuesser(seed), undefined, minutes).state.won) won++;
      if (won + GAMES - seed < target * GAMES) break;
    }
    if (won < target * GAMES) continue;
    console.error(`${players} ${id}: ${minutes} minutes, ${Math.round((100 * won) / GAMES)}% won`);
    break;
  }
});
