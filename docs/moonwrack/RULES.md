# Moonwrack

An original game for 2 to 4 players: a race for points in which each player
builds an engine from eight curios. Its setting, cards, card effects, wording and
drawings were made for this site. `engine/data.ts` holds every card. The way a
game runs (few cards that come back, a draft, attacks that can be answered, a
bonus for stopping first) follows the kind of game that Res Arcana is; keep its
cards, names and text out of ours.

## Setup

- Deal each player 2 of the 10 wreckers.
- Draft: deal 4 of the 44 curios each. In turn order from a random first player,
  everyone keeps one, then passes the rest to the next player. The last card of a
  packet is kept too. Deal 4 more each and pass the other way: eight curios each.
- In turn order, each secretly chooses one wrecker. The eight curios are shuffled
  into the satchel, and three are drawn. Wreckers are revealed together.
- Landmarks by depth 1/2/3: 2/2/1 with two players, 2/2/2 with three, 3/2/2 with
  four. All are visible from the start.
- 3 of the 8 figureheads are for sale. Players + 3 lanterns lie on the jetty.
- Everyone starts with one of each essence, a pearl included, and takes a
  lantern, last player first.

## An hour (round)

1. Tired cards are ready again. Everyone gathers their hourly essences and what
   they had put on their cards.
2. From the leader on, players take one action each until all have retired:
   play a curio, claim a landmark or figurehead, use a card, scrap a curio from
   the hand for a pearl or any two other essences, or retire.
3. If someone has 10 points now, or this was hour 10, the game ends.

Retiring swaps the lantern for one from the jetty and draws a curio. The first to
retire has a point extra until the next hour, and leads it.

## Storms

A storm of strength N hits every rival still out, one after the other from the
player who raised it. Each of them chooses:

- **take it**: lose N moss, and for each moss missing two other essences;
- **shelter**: tire a card that has shelter, and lose nothing;
- **overboard**: scrap a curio from the hand for nothing, and lose nothing else.

## Rulings

- **[M1]** Points only matter once everyone has retired. The lantern taken when
  retiring and the point for retiring first already count.
- **[M2]** The lantern given back cannot be taken again in the same move.
- **[M3]** A pearl stands in for any missing essence of a cost. The right essences
  are always spent first, so a payment never needs a choice.
- **[M4]** Pearls do not count as "one of your choice", neither to pay nor to gain.
- **[M5]** Discounts lower only the essences named, never below zero.
- **[M6]** The other essences that a storm takes go one at a time, each from the
  kind its victim has most of (ember, brine, gloam when equal). Pearls and
  essences on cards are safe. Who has nothing to lose is not asked, and who has
  no shelter and no curio in hand takes the storm at once.
- **[M7]** A card that can wake others can never be woken, so no chain is endless.
- **[M8]** An empty satchel is refilled with the player's scrapped curios. If there
  are none either, nothing is drawn.
- **[M9]** A use that would change nothing (drawing from nothing, a storm with
  nobody out) cannot be chosen.
- **[M10]** Hourly essences that depend on what you hold count what you held before
  the harvest.
- **[M11]** Ties go to the more valuable purse, a pearl counting double, and are
  shared after that.
- **[M12]** Packets, hands and the order of satchels are hidden. Essences, tables,
  scrapped curios and the number of cards are open.
- **[M13]** Turns are one action long and the next player follows at once, so there
  is no undo. The screen asks before every action instead.
- **[M14]** A shelter that is tired gives none, and one that was used for shelter
  cannot be used for anything else in that hour.
- **[M15]** Online games that began without a draft go on with these rules and the
  cards they had.

## Balance

Costs were tuned with a few hundred games between bots: they last 3 to 7 hours,
usually 4 or 5, with about seven actions per player and hour. After changing a card, look
at how often tables that hold it win, compared with the other cards.
