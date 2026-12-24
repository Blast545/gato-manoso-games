import type { JSX, ReactNode } from 'react';
import { ANIMALS, HABITATS } from '../engine/data';
import { GOALS, winners } from '../engine/scoring';
import type { Score } from '../engine/scoring';
import type { GameState } from '../engine/types';
import { AnimalIcon, HabitatIcon } from './art/Hexes';
import { HABITAT_NAME, colorOf } from './looks';
import { nameOf } from './Players';

/** What a land alone is worth, from the scores the bots reach. */
const RANKS: readonly [number, string][] = [
  [110, 'Spirit of the sierra'],
  [95, 'Naturalist'],
  [80, 'Ranger'],
  [60, 'Hiker'],
  [0, 'Day tripper'],
];

function headline(state: GameState, scores: readonly Score[], human: number): string {
  const [only] = scores;
  if (scores.length === 1 && only) {
    const rank = RANKS.find(([from]) => only.total >= from)?.[1];
    return `${only.total} points: ${rank}`;
  }
  const best = winners(scores);
  const names = best.map((i) => nameOf(state, i));
  if (names.length > 1) return `${names.join(' and ')} win together`;
  return best[0] === human ? 'You win!' : `${names[0]} wins`;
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
        <h2>{headline(state, scores, human)}</h2>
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
            {ANIMALS.map((a) =>
              row(
                <>
                  <AnimalIcon animal={a} /> {GOALS[a][state.goals[a]]?.name}
                </>,
                (s) => s.animals[a],
                a,
              ),
            )}
            {HABITATS.map((h) =>
              row(
                <>
                  <HabitatIcon habitat={h} /> {HABITAT_NAME[h]}
                </>,
                (s) => (
                  <>
                    {s.habitats[h]}
                    {s.leads !== undefined && s.leads[h] > 0 && <span className="lead"> +{s.leads[h]}</span>}
                  </>
                ),
                h,
              ),
            )}
            {state.edition === 1 && row('Smallest area again', (s) => s.balance, 'balance')}
            {row(state.edition === 1 ? 'Every two fireflies' : 'Fireflies', (s) => s.fireflies, 'fireflies')}
          </tbody>
          <tfoot>{row('Total', (s) => s.total, 'total')}</tfoot>
        </table>
      </div>
    </div>
  );
}
