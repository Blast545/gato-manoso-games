# Brass: sources and rulings

The rules players read are in the app (`src/games/brass/ui/Rules.tsx`). This file says where the
engine's facts come from and how it settles what the rulebook leaves open.

## Sources

- The published rulebook, read as text. Its tables are pictures, so they were not in that text.
- **Tile values, the card list, the town spaces and the routes are from memory of the game.** The
  totals agree with the rulebook: 45 tiles per player (11 cotton, 11 manufacturers, 7 breweries,
  5 potteries, 4 iron works, 7 coal mines), 64 cards, 9 merchant tiles, and decks that last exactly
  10, 9 and 8 rounds with 2, 3 and 4 players. Single entries have not been compared with a printed
  copy. If one is wrong, correct `engine/data.ts` or `engine/map.ts`; nothing else repeats them.

## Rulings

- **[B1] Links score turned tiles only.** A tile's link points count once it has turned over.
  Merchant towns always give 2.
- **[B2] Equally near coal mines.** The player chooses. A nearer mine must be emptied first.
- **[B3] Iron.** The player chooses among all works that hold iron, one cube at a time. The market
  is used only when no works holds any.
- **[B4] Merchant beer** comes only from the merchant tile sold to, not from its neighbour, and never
  pays for a railway.
- **[B5] A second railway** is a separate choice after the first is paid for: £10, a coal and a beer.
- **[B6] Shipping.** A new mine or works sells to the market after its own costs are paid, so that
  income cannot pay for the tile itself.
- **[B7] Building over a tile** needs a higher level of the same industry. Cubes on the old tile are
  lost and cannot pay for the new one.
- **[B8] Shared spaces.** If a town has a free space for that industry alone, a new tile goes there
  before a space shared with another industry.
- **[B9] Gloucester's gift** may be declined.
- **[B10] Starting again.** A player with no tiles and no links on the map may build with an industry
  card, or place a link, anywhere.
- **[B11] What is hidden.** Hands, the deck and the face-down cards. Money, points, own boards, and
  wild cards in hand are open.
- **[B12] Points never go below 0.**

## Computer opponents

They try every move of the current turn a few steps deep and judge the outcome with the weights in
`bots/evaluate.ts`. Those were tuned by letting bots with different weights play each other. They
average about 110 points, build networks well and sell goods less than a good player would.
