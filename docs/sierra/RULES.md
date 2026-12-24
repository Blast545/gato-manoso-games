# Sierra Mansa: rules

An original game for this site, for 1 to 4 players: draft land and animals, grow
a valley of your own, and score animal patterns and connected habitats. Its goals,
numbers, texts and drawings were made for it; do not copy any from published games.

## Pieces

- **Habitats and animals.** Every animal lives in two habitats and every habitat
  is home to two animals: condor (canyon, peaks), puma (peaks, forest), toucan
  (forest, grassland), capybara (grassland, lagoon), flamingo (lagoon, canyon).
- **60 land pieces** of three joined hexes, each a triangle in which every hex
  touches the other two (`clover` in `engine/data.ts`). There are twenty blends,
  three pieces of each: ten join two habitats, two hexes and one, and ten join
  three.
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

1. **Take** land from the trail with its two animals.
   - For a firefly, take the land from one place and the animals from another;
     what is left of the two stays together, in the place the animals were taken
     from.
   - Before that, for a firefly each time, send away the animals at any number
     of places. New ones are drawn first, then the others return to the bag.
   - Once per turn, if four or more animals on the trail are of one kind, all of
     these may be exchanged in the same way for free.
2. **Lay** the piece on free cells, at least one of them touching your land.
3. **Settle** each animal, in either order, on a free hex with its picture, or let
   it go. A den pays one firefly, to the first animal of its kind that settles
   there. An animal never moves again.
4. **End the turn.** Up to here everything can be undone, back to when new
   animals last came. Animals let go return to the bag, and new land joins the
   back of the trail. If all the animals on the trail are the same, they are
   redrawn.

Alone, the land at the front then leaves the trail, to the bottom of the stack,
and its animals return to the bag.

## The end

After 10 turns each:

- the goal of each animal, as printed in the game (`engine/scoring.ts`);
- 1 point per hex in your largest connected area of each habitat;
- for each habitat, 3 points to the player whose area is the largest of all, or 1
  to each who shares it. Alone, the area to beat has 7 hexes;
- 1 point for every firefly left.

The most points win. A tie goes to the player with more fireflies; players who
are still tied share the win. "Steps" always count cells, over gaps in the land too.

## Balance

In games between bots most goals bring 7 to 16 points on average (Round
dance less, since the bots do not plan for it) and a land about 90 in total,
with 18 of 20 animals settled. Nearly four fireflies come from dens.
`test/selfplay.test.ts` checks that bots stay above 70.

## Games from before

Such games go on with their own pieces and rules, saved on a device or in an
online room. `engine/legacy.ts` has the pieces, `edition` in the state tells the
rules apart, and `test/*-game.json` are recorded games. In all of them a firefly
joined the land at the front after every turn, which left the trail in a solo
game if it already had one; fireflies paid for mixing and, once per turn, for
moving an animal at the end of it; the smallest of the five areas counted twice
instead of the lead; and fireflies scored 1 point for every two.

- Until version 1.13: pieces of three hexes in three shapes.
- Version 1.11: pieces of four, one hex of each without a picture, and 9 turns.
- Before that: pairs of hexes with one animal each, animals that lived anywhere
  in their habitats, and 16 turns.
