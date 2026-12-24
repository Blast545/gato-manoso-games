// How to play, in the app's own words. docs/tickingpost/RULES.md has the
// exact rules.

import type { JSX } from 'react';
import { COST, CREW, TOOLS, TOOL_IDS } from '../engine/data';
import { Portrait } from './art/Crew';
import { Icon } from './art/Icon';

export function Rules({ onClose }: { onClose: () => void }): JSX.Element {
  return (
    <div className="rules" role="dialog" aria-label="Rules">
      <header className="topbar">
        <strong>How to play</strong>
        <button className="ghost" onClick={onClose}>Close</button>
      </header>
      <article className="rulesbody">
        <p>
          Somebody is posting parcels that tick. You are the night crew at the post office, and you have
          until midnight to stop every cog in the mechanism. You win or lose together.
        </p>

        <h2>The parcel</h2>
        <p>
          The cogs are numbered. The strip at the top shows how many there are of each number: two of the
          lowest and the highest, four of most, and six in the middle. They are dealt out into boxes, and
          you only see the numbers in your own. In every box they lie <b>in order, from low to high</b>.
        </p>

        <h2>Your turn</h2>
        <p>Do one of these. Then it is the next player’s turn.</p>
        <dl>
          <dt>Call a cog</dt>
          <dd>
            Point at a teammate’s cog and say a number that you hold yourself. If you are right, that cog and
            one of yours stop. If you are wrong, {COST.miss} minutes are gone, and a note on the cog says
            whether its number is higher or lower. Everyone also learns that you hold the number you called.
          </dd>
          <dt>Stop the last ones</dt>
          <dd>If you hold all the cogs of a number that still run, stop them by yourself.</dd>
          <dt>Tie a string</dt>
          <dd>
            Tie two neighbouring cogs of your own. Everyone sees whether they have the same number (the twine
            holds) or different ones (it snaps). This costs {COST.tie} minute. Before the first turn everybody ties one for free.
          </dd>
        </dl>
        <p>If you can neither call nor stop anything, you may also wait, for free.</p>

        <h2>The clock</h2>
        <p>
          It loses a minute every time the turn has gone around the table, and more for strings and wrong
          calls. At zero it strikes midnight, and the parcel goes off.
        </p>

        <h2>Tools</h2>
        <p>
          Everyone brings the tool of one colleague, and there are more on the shelf for whoever needs them.
          Use as many as you like during your turn, before your call. Each works once.
        </p>
        <ul className="tool-list">
          {TOOL_IDS.map((t) => (
            <li key={t}>
              <Portrait tool={t} />
              <p><b>{TOOLS[t].name}</b>, from {CREW[t].name}, who {CREW[t].job}. {TOOLS[t].help}</p>
            </li>
          ))}
        </ul>

        <h2>Difficult parcels</h2>
        <dl>
          <dt><Icon id="touchy" /> Touchy numbers</dt>
          <dd>
            A wrong call that lands on a cog with one of these numbers costs {COST.touchy} minutes. The time
            lost tells you whether the cog was touchy.
          </dd>
          <dt><Icon id="seal" /> Sealed numbers</dt>
          <dd>Nobody can call or stop them until as many numbers are finished as the seal says.</dd>
        </dl>
        <p>Each parcel says what else is unusual about it before you open it.</p>

        <h2>Reading the table</h2>
        <p>
          Small numbers under a hidden cog are pencil marks: every number it can still be, going by your own
          cogs and all the clues so far. Under your own cogs you see what the notes tell the others. You can
          put the pencil away in the menu if you would rather work it out yourself.
        </p>
        <p>
          The colleagues that a bot plays know only what you would know in their seat.
        </p>
      </article>
    </div>
  );
}
