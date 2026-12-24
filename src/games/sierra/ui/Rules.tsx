// How to play, in the app's own words. docs/sierra/RULES.md has the finer points.

import type { JSX } from 'react';
import { ANIMALS, HABITATS, ROUNDS, residents } from '../engine/data';
import { GOALS } from '../engine/scoring';
import { AnimalIcon, Defs, Firefly, HabitatIcon } from './art/Hexes';
import { GoalText } from './Goals';
import { ANIMAL_NAME, HABITAT_NAME } from './looks';

export function Rules({ onClose }: { onClose: () => void }): JSX.Element {
  return (
    <div className="rules" role="dialog" aria-label="Rules">
      <Defs />
      <header className="topbar">
        <strong>How to play</strong>
        <button className="ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <article className="rulesbody">
        <p>
          You look after a quiet valley in the mountains. Lay land around your campfire and give animals a
          home on it. After {ROUNDS} turns each, the land with the most points wins.
        </p>

        <h2>Your turn</h2>
        <ol>
          <li>
            <b>Take a pair</b> from the trail: a piece of land and the animal below it.
          </li>
          <li>
            <b>Lay the land</b> so that it touches yours. Any habitat may lie beside any other.
          </li>
          <li>
            <b>Settle the animal</b> on a free hex where it can live, anywhere on your land. If you can’t or
            don’t want to, let it go.
          </li>
        </ol>
        <p>Until you end your turn, you can take everything back.</p>

        <h2>Who lives where</h2>
        <ul className="homes">
          {HABITATS.map((h) => (
            <li key={h}>
              <HabitatIcon habitat={h} />
              <b>{HABITAT_NAME[h]}</b>
              {residents(h).map((a) => (
                <span key={a}>
                  <AnimalIcon animal={a} /> {ANIMAL_NAME[a]}
                </span>
              ))}
            </li>
          ))}
        </ul>
        <p>Each hex is home to one animal.</p>

        <h2>
          Fireflies <Firefly />
        </h2>
        <p>You start with one. You get more in two ways:</p>
        <ul>
          <li>
            After every turn, a firefly joins the pair that has waited longest, if it has none. Take the
            land of that pair and the firefly is yours.
          </li>
          <li>
            Some hexes have a <b>den</b>, a dashed circle with an animal in it. Settle that animal there from the
            trail and you gain a firefly.
          </li>
        </ul>
        <p>A firefly pays for one of these:</p>
        <ul>
          <li>
            <b>Mix pairs:</b> take the land of one pair and the animal of another.
          </li>
          <li>
            <b>Move an animal:</b> at the end of your turn, move one of your animals to another free hex
            where it can live. Once per turn.
          </li>
        </ul>

        <h2>Points</h2>
        <ul>
          <li>
            <b>Animals:</b> each kind has one goal per game, drawn from the fifteen below.
          </li>
          <li>
            <b>Habitats:</b> your largest connected area of each habitat scores 1 point per hex. The smallest
            of these five scores again, so don’t neglect any.
          </li>
          <li>
            <b>Fireflies:</b> 1 point for every two you have left.
          </li>
        </ul>
        <p>If players tie, the one whose smallest area is larger wins.</p>

        <h2>Playing alone</h2>
        <p>
          The pair that has waited longest gets its firefly as usual. If it is still there a turn later, it
          leaves the trail. Try to reach 100 points.
        </p>

        <h2>All goals</h2>
        <div className="goals">
          {ANIMALS.flatMap((a) => GOALS[a].map((_, i) => <GoalText key={`${a}${i}`} animal={a} index={i} />))}
        </div>
      </article>
    </div>
  );
}
