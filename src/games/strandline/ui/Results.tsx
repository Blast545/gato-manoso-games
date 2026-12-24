import type { JSX, ReactNode } from 'react';
import { CREATURES } from '../engine/data';
import { CREATURE_GOALS, TIDES, winners } from '../engine/scoring';
import type { Score } from '../engine/scoring';
import type { GameState } from '../engine/types';
import { CreatureIcon, Pearl } from './art/Rocks';
import { colorOf } from './looks';
import { nameOf } from './Players';

/** What a shore alone is worth, from the scores the bots reach. */
export const RANKS: readonly [from: number, name: string][] = [
  [90, 'Keeper of the tides'],
  [80, 'Pearl diver'],
  [68, 'Beachcomber'],
  [50, 'Rock hopper'],
  [0, 'Paddler'],
];

function headline(state: GameState, scores: readonly Score[], human: number): string {
  const [only] = scores;
  if (scores.length === 1 && only) {
    return `${only.total} points: ${RANKS.find(([from]) => only.total >= from)?.[1]}`;
  }
  const best = winners(scores);
  const names = best.map((i) => nameOf(state, i));
  if (names.length > 1) return `${names.join(' and ')} win together`;
  return best[0] === human ? 'You win!' : `${names[0]} wins`;
}

/** How far it is to the next rank. */
function nextRank(total: number): string {
  const next = [...RANKS].reverse().find(([from]) => from > total);
  return next ? `${next[1]} starts at ${next[0]} points.` : 'There is no higher rank.';
}

export function Results({
  state,
  human,
  children,
}: {
  state: GameState;
  human: number;
  children: ReactNode;
}): JSX.Element {
  const scores = state.scores ?? [];
  const [only] = scores;
  const row = (label: ReactNode, value: (s: Score) => ReactNode, key: string): JSX.Element => (
    <tr key={key}>
      <th scope="row">{label}</th>
      {scores.map((s, i) => (
        <td key={i}>{value(s)}</td>
      ))}
    </tr>
  );
  return (
    <div className="over" data-testid="game-over">
      <header>
        <div className="prompt-text">
          <h2>{headline(state, scores, human)}</h2>
          {scores.length === 1 && only && <p className="muted">{nextRank(only.total)}</p>}
        </div>
        {children}
      </header>
      <div className="over-table">
        <table>
          <thead>
            <tr>
              <td />
              {scores.map((_, i) => (
                <th key={i} scope="col" style={{ color: colorOf(i) }}>
                  {nameOf(state, i)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CREATURES.map((c) =>
              row(
                <>
                  <CreatureIcon creature={c} /> {CREATURE_GOALS[c].name}
                </>,
                (s) => s.creatures[c],
                c,
              ),
            )}
            {state.tides.map((t, i) => row(TIDES[t].name, (s) => s.tides[i], t))}
            {row(
              <>
                Pearls <Pearl n={0} />
              </>,
              (s) => s.pearls,
              'pearls',
            )}
          </tbody>
          <tfoot>{row('Total', (s) => s.total, 'total')}</tfoot>
        </table>
      </div>
    </div>
  );
}
