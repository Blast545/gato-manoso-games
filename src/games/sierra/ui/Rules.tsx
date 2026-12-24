// How to play, in the app's own words. docs/sierra/RULES.md has the finer points.

import type { JSX } from 'react';
import { ANIMALS, CROWD, HABITATS, ROUNDS, residents } from '../engine/data';
import { GOALS, LEAD, LONE_RIVAL } from '../engine/scoring';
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
            <b>Take land</b> from the trail: a triangle of three hexes, and the two animals that come with it.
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
        <p>Until you end your turn, you can take all of this back.</p>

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
          These are the animals you can find printed on each habitat. On each piece, one hex shows both of its
          animals.
        </p>

        <h2>
          Fireflies <Firefly />
        </h2>
        <p>
          You start with one. Some pictures have another beside them. That is a <b>den</b>: settle the animal
          there and you gain the firefly. When you take land, a firefly pays for either of these:
        </p>
        <ul>
          <li>
            <b>Mix:</b> take the land from one place on the trail and the animals from another.
          </li>
          <li>
            <b>New animals:</b> send away the animals at any places you choose, and others come.
          </li>
        </ul>
        <p>
          When the trail has {CROWD} or more of one animal, you may exchange all of these for free, once per
          turn. New animals are for everyone to see, so calling them can’t be undone.
        </p>

        <h2>Points</h2>
        <ul>
          <li>
            <b>Animals:</b> each kind has one goal per game, drawn from the fifteen below.
          </li>
          <li>
            <b>Habitats:</b> your largest connected area of each habitat scores 1 point per hex. If it is the
            largest of all players, you get {LEAD} more. Players who share the lead get 1 more each.
          </li>
          <li>
            <b>Fireflies:</b> 1 point for each one you have left.
          </li>
        </ul>
        <p>If players tie, the one with more fireflies wins.</p>

        <h2>Playing alone</h2>
        <p>
          After each of your turns, the land that has waited longest leaves the trail with its animals. An area
          of more than {LONE_RIVAL} hexes earns the {LEAD} extra points, and one of exactly {LONE_RIVAL} earns
          1. Try to reach 95 points.
        </p>

        <h2>All goals</h2>
        <div className="goals">
          {ANIMALS.flatMap((a) => GOALS[a].map((_, i) => <GoalText key={`${a}${i}`} animal={a} index={i} />))}
        </div>
        <p className="muted">A game that began before all land was triangles goes on with its earlier rules.</p>
      </article>
    </div>
  );
}
