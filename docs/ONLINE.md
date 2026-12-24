# Online games

Friends play on their own devices. One opens a game ("With friends" on the start
screen) and sends the link `/smallworld/?room=CODE`; the others open it, enter a
name and take a seat. The host can add bots up to the game's number of players.
Every game shares this lobby. With only a code, the main page finds the game.

## How it works

- `src/shared/online/room.ts` referees one table of any game: seats, turns, legality, taking back,
  and what each player may see. It knows nothing about the network,
  and gets the game's rules as a `GameRules` object ([GAMES.md](GAMES.md)).
- `src/server/worker.ts` runs on Cloudflare Workers. It serves the built app, and
  each room is a Durable Object with its players' WebSockets and its storage. A
  room sleeps while nobody moves and is deleted 30 days after the last activity.
- `src/shared/ui/online/` is the device's side. It reconnects on its own and draws the
  positions the server sends.

## Choices worth knowing

- **A device keeps its seat** with a secret in its local storage, so a reload or a
  lost connection changes nothing.
- **A player who is away can be replaced by a bot** by anyone at the table. The
  player gets the seat back by returning.
- **An away player's seat can be claimed by anyone with the link.** That is how a
  player moves to another device, and it relies on friends trusting each other.
- **Hidden information stays on the server**: coins, the face-down stacks, dice.
  The random numbers come from a 32-bit seed, though, so a determined programmer
  could work it out from the visible cards. Fine among friends, not for prizes.
- **Taking back** follows the solo rules (for Small World, A65): only the player to move, and never
  past a die, a discovery or the end of the turn.

## Put it online

The free Cloudflare plan is enough and asks for no card.

1. Create an account at <https://dash.cloudflare.com/sign-up>.
2. Under **Workers & Pages**, create an application by importing this GitHub
   repository.
3. Keep the name `smallworld-underground`: it must match `wrangler.jsonc`. Set the
   build command to `npm run build` and the deploy command to `npx wrangler deploy`.
4. Deploy. The main page is then at `https://smallworld-underground.<account>.workers.dev`,
   and every push to the production branch updates it.

From a computer, `npx wrangler login` and `npm run deploy` do the same.
Games in progress survive an update. Links from before there were several games
(`/?room=CODE`) still work, and rooms stored back then are Small World rooms.

Every pull request gets a preview at an address of its own, set up under `previews` in
`wrangler.jsonc`. Its rooms are separate from the live ones. A binding added for the
live site must be added there too.
