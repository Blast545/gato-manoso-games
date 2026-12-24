# Sierra Mansa: rules

An original game for this site, for 1 to 4 players: draft land and animals, grow
a valley of your own, and score animal patterns and connected habitats. Its goals,
numbers, texts and drawings were made for it; do not copy any from published games.

## Pieces

- **Habitats and animals.** Every animal lives in two habitats and every habitat
  is home to two animals: condor (canyon, peaks), puma (peaks, forest), toucan
  (forest, grassland), capybara (grassland, lagoon), flamingo (lagoon, canyon).
- **60 land pieces** of three joined hexes, in three shapes (`SHAPES` in
  `engine/data.ts`): row, bend and clover. Pieces are turned, never flipped.
  Each shape comes in twenty blends: ten join two habitats, two hexes and one,
  and ten join three.
- **Printed animals.** An animal can only live on a hex with its picture. On each
  piece one hex shows both residents of its habitat and two show one of them.
  Every animal is printed 24 times on each of its habitats.
  Every other piece has a den, a firefly beside a single picture.
- **100 animals** in a bag, 20 of each kind.
- **Goals**: three per animal. One of each is drawn per game, the same for all.

## Setup

Everyone starts with a campfire surrounded by one hex of each habitat, each with
one animal's picture and all five different, and one firefly. The campfire is
land, but no habitat, and no animal lives there. Four pieces of land with two
animals each form the trail. The first player is drawn.

## A turn

1. **Take** land from the trail with its two animals. For a firefly, take the land
   from one place and the animals from another; what is left of the two stays
   together, in the place the animals were taken from. A firefly lies with the
   land. One gained by taking land cannot pay for that same take.
2. **Lay** the piece on free cells, at least one of them touching your land.
3. **Settle** each animal, in either order, on a free hex with its picture, or let
   it go. A den pays one firefly, to the first animal of its kind that settles
   there from the trail. Moving an animal onto a den pays nothing and leaves the
   den in place.
4. Optionally **move** one of your animals to another free hex with its picture,
   for a firefly, once per turn.
5. **End the turn.** Up to here everything can be undone. Animals let go return to
   the bag, a firefly joins the land at the front if it has none, and new land
   joins the back. If all the animals on the trail are the same, they are redrawn.

Alone, land at the front that already has a firefly leaves the trail instead, to
the bottom of the stack, and its animals return to the bag.

## The end

After 10 turns each:

- the goal of each animal, as printed in the game (`engine/scoring.ts`);
- 1 point per hex in your largest connected area of each habitat;
- the smallest of those five areas once more;
- 1 point for every two fireflies left.

The most points win. A tie goes to the larger smallest area; players who are
still tied share the win. "Steps" always count cells, over gaps in the land too.

## Balance

In games between bots most goals bring 7 to 15 points on average (Round
dance less, since the bots do not plan for it) and a land about 88 in total.
`test/selfplay.test.ts` checks that bots stay above 70.

## Games from before

In version 1.11 land came in fours, with two animals each, and a game took 9
turns. Before that, land came in pairs of hexes with one animal each, animals
lived anywhere in their habitats, and a game took 16 turns. `engine/legacy.ts`
keeps such games playable, saved on a device or in an online room;
`test/four-game.json` and `test/old-game.json` are two of them.
