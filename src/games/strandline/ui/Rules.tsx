// How to play, in the app's own words. docs/strandline/RULES.md has the finer points.

import type { JSX } from 'react';
import { ROUNDS, SIZE } from '../engine/data';
import { TIDE_GROUPS } from '../engine/scoring';
import { Defs, Pearl } from './art/Rocks';
import { CreatureGoals, TideGoals } from './Goals';
import { RANKS } from './Results';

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
          The tide is out. Build a rocky shore, join its pools, and give the creatures that the sea left behind
          a pool they like. After {ROUNDS} turns each, the shore with the most points wins.
        </p>

        <h2>Your turn</h2>
        <ol>
          <li>
            <b>Take</b> one tile and one creature from the strandline. Two that touch are free. Otherwise you
            pay a pearl for every tile that lies between them.
          </li>
          <li>
            <b>Lay the tile</b> beside one you have, turned as you like. Your shore is {SIZE} places wide and{' '}
            {SIZE} deep.
          </li>
          <li>
            <b>Settle the creature</b> on any of your tiles without one, in a zone where it can live. If you
            can’t or don’t want to, let it go.
          </li>
        </ol>
        <p>Until you end your turn, you can take all of this back.</p>

        <h2>Pools</h2>
        <p>
          Every tile has one pool. Where two openings meet, the water runs on and both tiles belong to the same
          pool. An opening against rock or the edge of the shore is blocked. That is allowed.
        </p>
        <p>
          A pool is <b>closed</b> when none of its openings leads to an empty place. Its water turns dark, and
          nothing can join it anymore.
        </p>

        <h2>
          Pearls <Pearl />
        </h2>
        <p>
          You start with one. When you close a pool, you gain a pearl for every oyster in it. A pearl left at
          the end is worth 1 point. Pearls pay for:
        </p>
        <ul>
          <li>
            <b>Reaching:</b> take a tile and a creature that don’t touch.
          </li>
          <li>
            <b>A wave:</b> before you take, replace the whole strandline for one pearl. You can’t undo this.
          </li>
        </ul>

        <h2>Creatures</h2>
        <p>The top row is spray, the next two are shallows, and the last two are deep.</p>
        <div className="goals">
          <CreatureGoals />
        </div>

        <h2>Tide cards</h2>
        <p>Every game has three, the same for all players: one from each of these groups.</p>
        {TIDE_GROUPS.map((group, i) => (
          <section key={i} className="goals">
            <h3>{['Water', 'Rock', 'Life'][i]}</h3>
            <TideGoals tides={group} />
          </section>
        ))}

        <h2>Winning</h2>
        <p>The most points win. If players tie, the one with more pearls wins.</p>

        <h2>Playing alone</h2>
        <p>
          After each of your turns, the sea takes the tile and the creature at the left end of the strandline.
          Your points give you a rank:
        </p>
        <ul>
          {RANKS.map(([from, name]) => (
            <li key={name}>
              <b>{name}:</b> {from === 0 ? 'any score' : `${from} points`}
            </li>
          ))}
        </ul>
        <p>Today’s tide is the same solo game for everyone who plays it today, so you can compare scores.</p>
      </article>
    </div>
  );
}
