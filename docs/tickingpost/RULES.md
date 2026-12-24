# The Ticking Post: rules

A cooperative deduction game for 2 to 5, made for this site. The night crew of a
post office must stop every cog in a ticking parcel before midnight. It belongs to
a familiar family of games, in which everyone sees only their own sorted numbers,
but its setting, crew, parcels, tools, numbers, clues, wording and art are our own.

![A parcel for three, on a computer](screenshots/desktop.jpg)

## Setup

- The captain, the first person in seat order, picks one of 15 parcels (`engine/data.ts`).
- Numbers run from 1 to the parcel's highest. There are two cogs of the lowest and
  the highest number, six of the one or two in the middle, four of the others.
- All cogs are dealt evenly into boxes: one per player, or two each with two players.
  In a box they lie from low to high. Only the owner sees them.
- Each player gets the tool of a random colleague. The parcel says how many tools
  are on the shelf and how many are still to come.
- Starting with the captain, everyone ties one string for free. The captain begins.

## A turn

Use any number of tools, then do one of these:

- **Call** a number you hold on a teammate's running cog. Right: that cog and one of
  yours stop. Wrong: two minutes are lost, and the cog gets a note, "higher" or "lower".
- **Stop the last ones** of a number, if you hold all that still run.
- **Tie** two neighbouring running cogs of your own, for one minute. Everyone sees
  whether their numbers are the same or different.
- **Wait**, if you can neither call nor stop anything.

Players without running cogs are skipped. Whenever as many turns were taken as there
are players, the clock loses a minute. When a number is finished, the next tool arrives.

The crew wins when all cogs have stopped, and loses when the clock reaches zero. If
both happen in the same turn, it wins.

## Special parcels

- **Touchy** numbers: a wrong call that lands on one costs four minutes instead of two.
- **Sealed** numbers cannot be called or stopped until enough others are finished.
- **Fast** clock: two minutes a round. **No ties. No hints**: a wrong call is only a "no".
- **Flipped**: each box may run from high to low, and only its owner knows.

## Rulings

- **[T1]** A call must be possible by the cog's own notes and stamp. Conclusions
  drawn from neighbours are up to the player.
- **[T2]** After a right call, the caller's stamped cog of that number stops first,
  otherwise the leftmost.
- **[T3]** The time lost shows whether a wrongly called cog was touchy, so it is noted
  on the cog.
- **[T4]** Waiting is free, but only for those who cannot stop anything.
- **[T5]** The tuning fork counts stopped cogs too, so its answer stays true.
- **[T6]** Nothing can be undone, since every move tells somebody something.
- **[T7]** After a right call with oil, the same player goes again, as part of the same turn:
  the clock does not run in between. A wrong call wastes the oil.

## Difficulty

`test/tune.ts` finds the shortest clock with which bots and one careless teammate win
90% of games of the first parcel, falling to 50% for the last. The first five parcels
get a minute on top.
