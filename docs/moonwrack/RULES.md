# Moonwrack

An original game for 2 to 4 players: a race for points in which each player
builds an engine from a satchel of nine curios. Its setting, cards, numbers,
wording and drawings were made for this site. `engine/data.ts` holds every card.

## Setup

- Deal each player 2 of the 10 wreckers and 9 of the 44 curios. In turn order from
  a random first player, each secretly chooses one wrecker and four curios; the
  other five are shuffled into their satchel. Wreckers are revealed together.
- Landmarks by depth 1/2/3: 2/2/1 with two players, 2/2/2 with three, 3/2/2 with
  four. All are visible from the start.
- 3 of the 8 figureheads are for sale. Players + 3 lanterns lie on the jetty.
- Everyone starts with two each of ember, brine, moss and gloam, and takes a lantern, last player first.

## An hour (round)

1. Tired cards are ready again, and everyone gathers their hourly essences.
2. From the leader on, players take one action each until all have retired:
   play a curio, claim a landmark or figurehead, use a card, scrap a curio from
   the hand, or retire.
3. If someone has 13 points now, or this was hour 8, the game ends.

Retiring swaps the lantern for one from the jetty and draws a curio. The first to
retire leads the next hour.

## Rulings

- **[M1]** Points only matter once everyone has retired. The lantern taken when
  retiring already counts, so the Keeper's Lantern can decide the last hour.
- **[M2]** The lantern given back cannot be taken again in the same move.
- **[M3]** A pearl stands in for any missing essence of a cost. The right essences
  are always spent first, so a payment never needs a choice.
- **[M4]** Pearls do not count as "one of your choice", neither to pay nor to gain.
- **[M5]** Discounts lower only the essences named, never below zero.
- **[M6]** A storm takes essences one at a time, each from the kind its victim has
  most of (ember, brine, moss, gloam when equal). Pearls are safe. It misses
  players who have retired or have shelter.
- **[M7]** A card that can wake others can never be woken, so no chain is endless.
- **[M8]** An empty satchel is refilled with the player's scrapped curios. If there
  are none either, nothing is drawn.
- **[M9]** A use that would change nothing (drawing from nothing, a storm with
  nobody out) cannot be chosen.
- **[M10]** Hourly essences that depend on what you hold count what you held before
  the harvest.
- **[M11]** Ties go to the more valuable purse, a pearl counting double, and are
  shared after that.
- **[M12]** Hands and the order of satchels are hidden. Essences, tables, scrapped
  curios and the number of cards are open.
- **[M13]** Turns are one action long and the next player follows at once, so there
  is no undo. The screen asks before every action instead.

## Balance

Costs were tuned with a few hundred games between bots: they last 4 to 7 hours,
usually 6, with about six actions per player and hour. After changing a card, look
at how often tables that hold it win, compared with the other cards.
