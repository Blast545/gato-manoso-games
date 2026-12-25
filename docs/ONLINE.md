# Online games

Friends play on their own devices. One opens a game ("With friends" on the start
screen) and sends the link `/smallworld/?room=CODE`; the others open it, enter a
name and take a seat. The host can add bots up to the game's number of players.
Every game shares this lobby. With only a code, the main page finds the game.

## How it works

Unless noted, these files are in the shared code, [gato-manoso-template](https://github.com/blast545/gato-manoso-template).

- `src/shared/online/room.ts` referees one table of any game: seats, turns, legality, taking back,
  and what each player may see. It knows nothing about the network,
  and gets the game's rules as a `GameRules` object ([GAMES.md](GAMES.md)).
- `src/shared/server/worker.ts` runs on Cloudflare Workers. It serves the built app, and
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
3. Keep the name `gato-manoso-games`: it must match `wrangler.jsonc`. Set the
   build command to `npm run build` and the deploy command to `npx wrangler deploy`.
4. Deploy. The main page is then at `https://gato-manoso-games.<account>.workers.dev`,
   and every push to the production branch updates it.

From a computer, `npx wrangler login` and `npm run deploy` do the same.
Games in progress survive an update. Links from before there were several games
(`/?room=CODE`) still work, and rooms stored back then are Small World rooms.

Every pull request gets a preview at an address of its own, set up under `previews` in
`wrangler.jsonc`. Its rooms are separate from the live ones. A binding added for the
live site must be added there too.

## The password

One password, shared with friends, can stand in front of the whole site: every page,
invite link and online game (`src/shared/online/gate.ts` in the template). A device is asked once and
remembers for 400 days. An invite link still leads to its game after signing in. The
password is a secret in Cloudflare and never belongs in this public repository.
**Without the secret the live site is open to everyone.**

Set it in the [Cloudflare dashboard](https://dash.cloudflare.com):

1. **Workers & Pages**, `gato-manoso-games`, **Settings**.
2. Under **Variables and Secrets**, **Add**. Type **Secret**, name `SITE_PASSWORD`,
   and the password as its value. A few words are easier to type and harder to
   guess than one. Capitals count.
3. **Deploy**.
4. For previews, choose **Previews Base** in the same section and add the same secret.
   Previews stay closed without it. Only previews created afterwards get it.

Changing the value asks everyone again; removing the secret opens the site.

Worth knowing:

- On an iPhone, an app on the home screen may ask once more than Safari did.
- A device that is already signed in keeps its offline copy even after a change.
- Icons and web manifests stay public: browsers fetch them without signing in.
- With the password check, every file counts as a request to the Worker. The free
  plan's daily allowance is far above what a group of friends needs.
- To try it on a computer: `npx wrangler dev --var "SITE_PASSWORD:some words"`.
