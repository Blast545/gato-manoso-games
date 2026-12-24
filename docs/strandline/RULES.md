# Strandline: rules

An original game for this site, for 1 to 4 players: take a tile and a creature
from the strandline, build a rocky shore of your own, join its pools, and settle
the creatures where they score. The names, pieces, goals, numbers, wording and art
were made for it; do not copy any from published games, and keep it apart from
Sierra Mansa: squares and pools here, hexes and habitats there.

## Pieces

- **84 tiles**, each a square of rock with one pool and one to four mouths (`KINDS`
  in `engine/data.ts`). 28 of them have an oyster.
- **90 creatures** in a bag, 18 of each kind: crab, anemone, shrimp, octopus and
  starfish.
- **9 tide cards** in three groups: water, rock and life. A game uses one of each,
  the same for all.
- **A shore** of five by five places per player. The top row is spray, the next two
  are shallows, the last two are deep. Crabs and anemones live in spray and
  shallows, shrimps in shallows and deep, octopuses in the deep, starfish anywhere.

## Setup

Everyone starts with a tile with four mouths in the middle of the shore, and one
pearl. The strandline has four tiles, and five creatures in the gaps under them, so
that tile *i* touches creatures *i* and *i + 1*. The first player is drawn.

## A turn

1. Optionally, as often as you can pay: **call a wave** for a pearl. All of the
   strandline is replaced. The tiles go under the stack; the creatures return to the
   bag once the new ones are drawn.
2. **Take** one tile and one creature. This costs a pearl for every tile that lies
   between the two, so nothing if they touch.
3. **Lay** the tile, turned as you like, on an empty place that shares a side with
   one of your tiles. Mouths need not match.
4. **Settle** the creature on any of your tiles without one, in a zone where it
   lives, or let it go. It never moves again.
5. **End the turn.** Up to here everything can be undone, back to the last wave. A
   creature let go returns to the bag. The strandline closes up and is filled from
   its right end.

Alone, the tile and the creature at the left end then wash away, before it is filled.

## Pools

Water runs on where two mouths meet, and these tiles are one pool. A mouth against
rock or the edge of the shore is blocked. A pool is **closed** once no mouth of it
leads to an empty place, and stays so. Whoever closes a pool gains a pearl for every
oyster in it at once; one tile can close several pools.

## The end

After 16 turns each: the five creatures and the three tide cards score as printed in
the game (`engine/scoring.ts`), and every pearl left is worth 1 point. The most
points win, then the most pearls; players who are still tied share the win.

*Today's tide* is a solo game whose seed is the date on the device, as a number like
20261224.

## Balance

Bots score 77 on average alone and 74 with three at the table, and 62 to 95 at the
ends (40 games each). Each creature brings 5 to 11 points on average and each tide card
6 to 11. `test/selfplay.test.ts` checks that bots stay above 65. The ranks in
`ui/Results.tsx` come from these scores.
