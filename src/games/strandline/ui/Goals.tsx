// What scores: the five creatures, always the same, and the three tide cards of this game.

import type { JSX } from 'react';
import { CREATURES, HOMES } from '../engine/data';
import type { Creature } from '../engine/data';
import { CREATURE_GOALS, TIDES } from '../engine/scoring';
import type { Goal, Score, TideId } from '../engine/scoring';
import { CreatureIcon } from './art/Rocks';
import { MiniShore } from './Board';
import { ZONE_NAME, count } from './looks';

function GoalCard({
  goal,
  creature,
  points,
  testId,
}: {
  goal: Goal;
  creature?: Creature;
  points?: number | undefined;
  testId: string;
}): JSX.Element {
  return (
    <div className={creature ? 'goal' : 'goal tide'}>
      {(creature || points !== undefined) && (
        <div className="goal-mark">
          {creature && <CreatureIcon creature={creature} />}
          {points !== undefined && (
            <strong data-testid={testId} aria-label={count(points, 'point')}>
              {points}
            </strong>
          )}
        </div>
      )}
      <div className="goal-text">
        <h4>{goal.name}</h4>
        <p>{goal.text}</p>
        {creature && <p className="muted">Lives in: {HOMES[creature].map((z) => ZONE_NAME[z].toLowerCase()).join(', ')}</p>}
      </div>
      <figure>
        <MiniShore shore={goal.example.shore} />
        <figcaption>{count(goal.example.points, 'point')}</figcaption>
      </figure>
    </div>
  );
}

export const CreatureGoals = ({ score }: { score?: Score }): JSX.Element => (
  <>
    {CREATURES.map((c) => (
      <GoalCard key={c} goal={CREATURE_GOALS[c]} creature={c} points={score?.creatures[c]} testId={`goal-${c}`} />
    ))}
  </>
);

export const TideGoals = ({ tides, score }: { tides: readonly TideId[]; score?: Score }): JSX.Element => (
  <>
    {tides.map((t, i) => (
      <GoalCard key={t} goal={TIDES[t]} points={score?.tides[i]} testId={`tide-${i}`} />
    ))}
  </>
);

export function Goals({ tides, score }: { tides: readonly TideId[]; score: Score }): JSX.Element {
  return (
    <div className="goals" data-testid="goals">
      <h3>Tide cards of this game</h3>
      <TideGoals tides={tides} score={score} />
      <h3>Creatures</h3>
      <CreatureGoals score={score} />
    </div>
  );
}
