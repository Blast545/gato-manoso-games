# Gato Mañoso Games

Board games in the browser: alone against bots, offline, or online with friends
who each play on their own device. The main page lists the games; each has its own
page and can be installed on a phone.

| Game | Address | Documents |
| --- | --- | --- |
| Small World Underground, 2 to 5 players | `/smallworld/` | [docs/smallworld](docs/smallworld/) |
| Brass: Birmingham, 2 to 4 players | `/brass/` | [docs/brass](docs/brass/) |
| Sierra Mansa, 1 to 4 players | `/sierra/` | [docs/sierra](docs/sierra/) |
| Moonwrack, 2 to 4 players | `/moonwrack/` | [docs/moonwrack](docs/moonwrack/) |
| The Ticking Post, 2 to 5 players, cooperative | `/tickingpost/` | [docs/tickingpost](docs/tickingpost/) |
| Strandline, 1 to 4 players | `/strandline/` | [docs/strandline](docs/strandline/) |

[docs/GAMES.md](docs/GAMES.md) explains how the games share one site and how to
add one.

![The main page](docs/screenshots/main-page.jpg)

![Moonwrack, on a computer](docs/moonwrack/screenshots/desktop.jpg)

![Brass: Birmingham in the Rail Era, on a computer](docs/brass/screenshots/desktop.jpg)

![Sierra Mansa, on a computer](docs/sierra/screenshots/desktop.jpg)

![Strandline, on a computer](docs/strandline/screenshots/desktop.jpg)

![Small World Underground during a conquest, on a computer](docs/smallworld/screenshots/desktop.jpg)

Built with Vite + React + TypeScript (strict). No state-management library,
no component library, no CSS framework — plain CSS keeps the bundle small and
every style auditable. Each game's rules engine is pure TypeScript
with zero UI dependencies and runs headless in Node.

## Run it

```bash
npm install
npm run dev            # local development
npm run dev -- --host  # expose on your LAN — open the printed URL on your
                       # iPhone in Safari, then Share > Add to Home Screen
```

Production build + preview (what the E2E tests run against):

```bash
npm run build
npm run preview -- --host
```

## Play online

```bash
npm run online         # build, then app and game server at http://localhost:8787
```

One player opens a game under "With friends" and sends the link; the others take
a seat, and bots can fill the rest. [docs/ONLINE.md](docs/ONLINE.md) explains how
it works and how to put it on a public address with Cloudflare's free plan.

While developing, run `npm run dev:server` next to `npm run dev`. The solo game
needs no server, so `dist/` can also go on any static host.

`dist/` and `node_modules/` are build/dependency artifacts and are **not** committed
(`.gitignore`) — always `npm run build` fresh before deploying so the bundle, the
service-worker version and the on-screen `v<version> · build <time>` stamp are current.

The production build embeds a strict Content-Security-Policy (`script-src 'self'`,
same-origin everything). `public/_headers` adds what a `<meta>` tag cannot express,
such as `frame-ancestors 'none'`, on Cloudflare and Netlify.

## Verify

```bash
npm run verify
```

Runs, in order: strict typecheck, ESLint, the full Vitest suite (rule-cluster
unit tests + 2,000 random-legal-action self-play games + 500 all-bot games
with invariants and determinism replays at every step), the production build,
and a Playwright end-to-end game on an emulated iPhone viewport (full game vs
4 bots to a declared winner, offline relaunch, resume-from-save).

Self-play failures dump seed + action log into `selfplay-failures/`; fixed
ones are promoted to `src/games/smallworld/test/regressions/` and replayed forever.

## Docs

- `docs/GAMES.md` — how the games share one site, and how to add one
- `docs/ONLINE.md` — how online play works and how to host it
- `docs/smallworld/rulebook.txt` — transcription of the rulebook the game was built from
- `docs/smallworld/RULES.md` — implementation-ready rules spec (also rendered in-app)
- `docs/smallworld/ASSUMPTIONS.md` — every rules judgment call, for auditing
- `docs/smallworld/TEST_PLAN.md` — what the tests assert

## Architecture

```
src/games/smallworld/   engine/ (pure rules), bots/, ui/, test/
src/games/brass/        the same, for Brass: Birmingham
src/games/sierra/       the same, for Sierra Mansa, an original wildlife puzzle
src/games/strandline/   the same, for Strandline, an original tide pool puzzle
src/shared/             the lobby, online rooms, solo saves, base styles
src/home/               the main page
src/server/             Cloudflare Worker: serves the site and hosts the rooms
```

In Small World, `applyAction` is the only way state changes; `getLegalActions` is the single
source of legality; the whole game is a pure function of
`(config, seed, action sequence)`; hidden information (the face-down
Place/Relic deck, opponents' coin totals, stack orders) is masked by
`getVisibleState`, which both the UI and the bots consume.

## Art credits

- Race portraits, monsters, figures, terrain and the start screen are original
  drawings in `src/games/smallworld/ui/art/`. `node scripts/make-icons.mjs` renders the app icons
  from them. The pictures of Brass are our own 3D models, rendered by
  `scripts/brass-art/`; its app icons come from `scripts/make-brass-app-icons.mjs`.
  Sierra Mansa is drawn in `src/games/sierra/ui/art/` and `scripts/make-sierra-app-icons.mjs`.
- Power, relic and interface icons are from [game-icons.net](https://game-icons.net)
  by Lorc, Delapouite and contributors, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
  The start screens carry the same credit; keep it there.
- Fonts: Skranji, Alegreya Sans, Cinzel and Caprasimo, all under the SIL Open Font License
  (license texts next to the font files).
