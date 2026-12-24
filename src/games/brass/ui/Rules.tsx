// How to play, in the app's own words. docs/brass/ASSUMPTIONS.md has the
// rulings on the finer points.

import type { JSX } from 'react';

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
          You are an industrialist in the English Midlands. Build industries, join them with canals and
          later railways, and have the most points after two eras.
        </p>

        <h2>Your turn</h2>
        <p>
          You take two actions (one in the very first round) and give up a card for each. Afterwards you
          draw back up to eight cards while the deck lasts.
        </p>
        <dl>
          <dt>Build</dt>
          <dd>
            Place the lowest tile of an industry. A <b>town card</b> builds anything in that town, wherever
            it is. An <b>industry card</b> builds that industry anywhere in your network: towns with your
            tiles or touched by your links. If you have nothing on the map, you may start anywhere. In the
            Canal Era you can have one tile per town.
          </dd>
          <dt>Link</dt>
          <dd>
            Extend your network. A canal costs £3. A railway costs £5 and a coal; a second one in the same
            action costs £10, a coal and a beer.
          </dd>
          <dt>Sell</dt>
          <dd>
            Turn over cotton mills, manufacturers and potteries that are linked to a merchant who buys
            them. Most need beer. One action sells as many tiles as you can supply.
          </dd>
          <dt>Develop</dt>
          <dd>Throw away one or two of your lowest tiles, for an iron each, to reach better ones.</dd>
          <dt>Loan</dt>
          <dd>Take £30. Your income drops by three levels, never below −£10.</dd>
          <dt>Scout</dt>
          <dd>
            Give up three cards for a wild town card and a wild industry card, if you hold no wild card.
          </dd>
          <dt>Pass</dt>
          <dd>Throw away a card and do nothing.</dd>
        </dl>

        <h2>Coal, iron and beer</h2>
        <ul>
          <li>
            <b>Coal</b> must reach you over links, anyone’s. It comes free from the nearest mine that has
            some, whoever owns it. If no mine is linked, you buy from the market, and for that you need a
            link to a merchant town.
          </li>
          <li>
            <b>Iron</b> needs no links. It comes free from any iron works that has some, or else from the
            market.
          </li>
          <li>
            <b>Beer</b> comes from your own breweries anywhere, from another player’s brewery if it is
            linked, or from the merchant you sell to. Merchant beer also earns a gift, shown above the
            town.
          </li>
          <li>
            A new coal mine linked to a merchant town, and any new iron works, sells cubes to the market
            at once while there is room.
          </li>
        </ul>

        <h2>Turning tiles over</h2>
        <p>
          Goods turn over when sold; mines, works and breweries when their last cube or barrel is used,
          by anyone. A turned tile moves your income up and will score.
        </p>

        <h2>Building over tiles</h2>
        <p>
          You can replace your own tile with a higher level of the same industry. Another player’s coal
          mine or iron works can be replaced only when there is none of that cube left on the map or in
          the market.
        </p>

        <h2>End of a round</h2>
        <p>
          Whoever spent the least goes first in the next round. Then everyone receives their income. If
          yours is negative and you cannot pay, you give up tiles for half their cost, and lose a point
          for each pound still missing. The last round of the game pays no income.
        </p>

        <h2>End of an era</h2>
        <p>
          An era ends when all cards are played: 10 rounds with two players, 9 with three, 8 with four.
          Each link scores the link points of the places it joins: those on turned tiles, and 2 for a
          merchant town. Then your turned tiles score.
        </p>
        <p>
          After the Canal Era all links and all level 1 tiles leave the map, merchants get new beer and
          the cards are dealt again. Higher tiles stay and score a second time.
        </p>
        <p>After the Rail Era the most points win. Income breaks a tie, then money.</p>
      </article>
    </div>
  );
}
