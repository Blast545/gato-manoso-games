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
            <b>Take land</b> from the trail: four hexes in one piece, and the two animals that come with it.
          </li>
          <li>
            <b>Lay the land</b> so that it touches yours. Any habitat may lie beside any other.
          </li>
          <li>
            <b>Settle both animals</b> on free hexes that show their picture, anywhere on your land. A hex
            with two pictures takes either animal, but only one. If you can’t or don’t want to settle an
            animal, let it go.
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
        <p>
          These are the animals you can find printed on each habitat. Each piece has one hex without a picture
          and one with both.
        </p>

        <h2>
          Fireflies <Firefly />
        </h2>
        <p>You start with one. You get more in two ways:</p>
        <ul>
          <li>
            After every turn, a firefly joins the land that has waited longest, if it has none. Take that
            land and the firefly is yours.
          </li>
          <li>
            Some pictures have a firefly beside them. That is a <b>den</b>: settle the animal there from the
            trail and you gain the firefly.
          </li>
        </ul>
        <p>A firefly pays for one of these:</p>
        <ul>
          <li>
            <b>Mix:</b> take the land from one place on the trail and the animals from another.
          </li>
          <li>
            <b>Move an animal:</b> at the end of your turn, move one of your animals to another free hex
            with its picture. Once per turn.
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
          The land that has waited longest gets its firefly as usual. If it is still there a turn later, it
          leaves the trail. Try to reach 95 points.
        </p>

        <h2>All goals</h2>
        <div className="goals">
          {ANIMALS.flatMap((a) => GOALS[a].map((_, i) => <GoalText key={`${a}${i}`} animal={a} index={i} />))}
        </div>
      </article>
    </div>
  );
}
