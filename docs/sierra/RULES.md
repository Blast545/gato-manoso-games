# Sierra Mansa: rules

An original game for this site, for 1 to 4 players: draft land and animals, grow
a valley of your own, and score animal patterns and connected habitats. Its goals,
numbers, texts and drawings were made for it; do not copy any from published games.

## Pieces

- **Habitats and animals.** Every animal lives in two habitats and every habitat
  is home to two animals: condor (canyon, peaks), puma (peaks, forest), toucan
  (forest, grassland), capybara (grassland, lagoon), flamingo (lagoon, canyon).
- **80 land pieces** of two hexes side by side. Each of the ten pairs of
  different habitats comes six times, two of them with a den. Each habitat comes
  as a double four times, two of them with a den. Every animal has three dens in
  each of its habitats.
- **100 animals** in a bag, 20 of each kind.
- **Goals**: three per animal. One of each is drawn per game, the same for all.

## Setup

Everyone starts with a campfire surrounded by one hex of each habitat, and one
firefly. The campfire is land, but no habitat, and no animal lives there. Four
pairs of a land piece and an animal form the trail. The first player is drawn.

## A turn

1. **Take** a pair from the trail. For a firefly, take the land of one pair and
   the animal of another; what is left of the two becomes one pair, in the place of
   the one whose animal was taken. A firefly lies with the land of its pair. One
   gained by taking a pair cannot pay for that same take.
2. **Lay** the land on two free cells, at least one of them touching your land.
3. **Settle** the animal on a free hex of a habitat where it lives, or let it go.
   A den pays one firefly, to the first animal of its kind that settles there from
   the trail. Moving an animal onto a den pays nothing and leaves the den in place.
4. Optionally **move** one of your animals to another free hex where it can live,
   for a firefly, once per turn.
5. **End the turn.** Up to here everything can be undone. An animal let go returns
   to the bag, a firefly joins the front pair if it has none, and a new pair
   joins the back. If all four animals are the same, all four are redrawn.

Alone, a front pair that already has a firefly leaves the trail instead, its land
to the bottom of the stack and its animal to the bag.

## The end

After 16 turns each:

- the goal of each animal, as printed in the game (`engine/scoring.ts`);
- 1 point per hex in your largest connected area of each habitat;
- the smallest of those five areas once more;
- 1 point for every two fireflies left.

The most points win. A tie goes to the larger smallest area; players who are
still tied share the win. "Steps" always count cells, over gaps in the land too.

## Balance

In games between bots each goal brings 8 to 14 points on average (Reflections
less, since the bots do not plan for it) and a land about 93 in total.
`test/selfplay.test.ts` checks that bots stay above 75.
