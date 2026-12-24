// How to play. docs/moonwrack/RULES.md is the full text with the rulings.

import type { JSX } from 'react';
import { ESSENCES, FIRST_AWAY, GOAL, LAST_ROUND, OPENING_HAND, PACKET_SIZE, PACK_SIZE } from '../engine/data';
import { EssenceIcon } from './art/Essence';

export function Rules({ onClose }: { onClose: () => void }): JSX.Element {
  return (
    <div className="rules" role="dialog" aria-label="Rules">
      <header className="topbar">
        <strong>How to play</strong>
        <button className="ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <article className="rulesbody">
        <p>
          Once in a hundred years the tide goes out so far that a drowned city stands dry for one night. You are a
          wrecker with a satchel of magical curios. Use them to gather essences, claim landmarks and light
          their lamps. The first to have {GOAL} points at the end of an hour wins.
        </p>

        <h2>Before you set out</h2>
        <p>
          Draft {PACK_SIZE} curios: keep one of {PACKET_SIZE}, pass the rest to the next player, and go on until the
          packets are gone. Do the same once more, passing the other way. Then choose one of your two wreckers,
          shuffle your curios into your satchel and draw {OPENING_HAND}. You will see only these eight all game, again
          and again. Everyone starts with one of each essence, and takes a lantern; the player who will act last
          chooses first.
        </p>

        <h2>Essences</h2>
        <ul className="essence-list">
          {ESSENCES.map((e) => (
            <li key={e}>
              <EssenceIcon id={e} /> {e}
            </li>
          ))}
        </ul>
        <p>
          You pay for everything with essences. A <b>pearl</b> can stand in for any other essence in a cost, and is
          spent only when you lack the right one. Where a card says “of one kind”, choose ember, brine, moss or
          gloam. Pearls do not count there.
        </p>

        <h2>An hour</h2>
        <p>
          First everyone gathers what their cards bring <b>hourly</b>. Then you take turns, one action each, until all
          have retired. The next hour begins with the player who retired first, and all tired cards are ready again.
        </p>

        <h2>Your turn: one of these</h2>
        <dl>
          <dt>Play a curio</dt>
          <dd>Pay its cost and put it on your table. You can use it from your next turn on.</dd>
          <dt>Claim a landmark or a figurehead</dt>
          <dd>
            Pay its cost and it is yours. Some landmarks are under water at first; the picture says from which hour you
            can reach them. When a figurehead is sold, another takes its place.
          </dd>
          <dt>Use a card</dt>
          <dd>
            Do what it says after “Use”. The card is then tired until the next hour. If it has several uses, choose
            one. A use marked “Any time” does not tire it.
          </dd>
          <dt>Scrap a curio from your hand</dt>
          <dd>Take any two essences other than pearls, or one pearl.</dd>
          <dt>Retire</dt>
          <dd>
            You are done for this hour. Swap your lantern for another one from the jetty and draw a curio. The lantern
            works until you retire again. The first to retire has {FIRST_AWAY} extra point until the next hour, and
            begins it.
          </dd>
        </dl>

        <h2>What cards do</h2>
        <dl>
          <dt>Light a lamp</dt>
          <dd>Each lamp is worth a point, and stays on the card for good.</dd>
          <dt>Storm</dt>
          <dd>
            It hits every rival who is still out. For each point of its strength you lose one moss, which holds
            things fast, or else two other essences of the kinds you have most of. Pearls are safe. To lose nothing,
            tire a card with <b>shelter</b>, or throw a curio from your hand overboard.
          </dd>
          <dt>Put essences on a card</dt>
          <dd>They wait there, safe from storms, and are yours at the start of the next hour.</dd>
          <dt>Wake</dt>
          <dd>Make a tired card of yours ready again. Cards that can wake others cannot be woken.</dd>
          <dt>Draw</dt>
          <dd>Take the next curio from your satchel. When it is empty, your scrapped curios go back in, shuffled.</dd>
        </dl>

        <h2>The end</h2>
        <p>
          The game ends after the hour in which someone reaches {GOAL} points, or after hour {LAST_ROUND} when the sea
          returns. Most points win. A tie goes to the player with more essences left, where a pearl counts as two.
        </p>
      </article>
    </div>
  );
}
