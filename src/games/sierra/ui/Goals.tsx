// The five goals of this game, and what the land in view scores for each.

import type { JSX } from 'react';
import { ANIMALS, HABITATS, HOMES } from '../engine/data';
import type { Animal, Habitat } from '../engine/data';
import { GOALS } from '../engine/scoring';
import type { Goal, Goals as GoalsInPlay, Score } from '../engine/scoring';
import type { Land } from '../engine/types';
import { AnimalIcon, HabitatIcon } from './art/Hexes';
import { MiniLand } from './Board';
import { ANIMAL_NAME, HABITAT_NAME, count } from './looks';

const exampleLand = (goal: Goal): Land =>
  Object.fromEntries(
    Object.entries(goal.example.cells).map(([key, text]) => {
      const [habitat, animal] = text.split(' ');
      return [key, { habitat: habitat as Habitat, homes: [], den: null, animal: (animal as Animal | undefined) ?? null }];
    }),
  );

export function GoalText({ animal, index, points }: { animal: Animal; index: number; points?: number | undefined }): JSX.Element {
  const goal = GOALS[animal][index];
  if (!goal) return <></>;
  const [a, b] = HOMES[animal];
  return (
    <div className="goal">
      <div className="goal-mark">
        <AnimalIcon animal={animal} />
        {points !== undefined && (
          <strong data-testid={`goal-${animal}`} aria-label={count(points, 'point')}>
            {points}
          </strong>
        )}
      </div>
      <div>
        <h4>
          {goal.name}
          <span
            className="goal-homes"
            role="img"
            aria-label={`${ANIMAL_NAME[animal]}, lives in ${HABITAT_NAME[a].toLowerCase()} and ${HABITAT_NAME[b].toLowerCase()}`}
          >
            <HabitatIcon habitat={a} />
            <HabitatIcon habitat={b} />
          </span>
        </h4>
        <p>{goal.text}</p>
      </div>
      <figure>
        <MiniLand land={exampleLand(goal)} />
        <figcaption>{count(goal.example.points, 'point')}</figcaption>
      </figure>
    </div>
  );
}

export function Goals({ goals, score }: { goals: GoalsInPlay; score: Score }): JSX.Element {
  return (
    <div className="goals" data-testid="goals">
      {ANIMALS.map((a) => (
        <GoalText key={a} animal={a} index={goals[a]} points={score.animals[a]} />
      ))}
      <div className="goal areas">
        <div>
          <h4>Largest areas</h4>
          <span className="muted">1 point per hex; the smallest counts twice</span>
        </div>
        <ul>
          {HABITATS.map((h) => (
            <li key={h} title={HABITAT_NAME[h]} aria-label={`${HABITAT_NAME[h]}: ${score.habitats[h]}`}>
              <HabitatIcon habitat={h} />
              <b>{score.habitats[h]}</b>
            </li>
          ))}
          <li aria-label={`Smallest again: ${score.balance}`}>
            <b>+{score.balance}</b>
          </li>
        </ul>
      </div>
    </div>
  );
}
