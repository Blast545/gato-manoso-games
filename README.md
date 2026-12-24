# Small World Underground — digital edition

A complete implementation of Days of Wonder's **Small World Underground**
(base game, 2–5 players): alone against 1–4 heuristic bots, offline, as an
installable PWA, or online with friends who each play on their own device. On a computer the map,
players, region details and log share one screen; on a phone the map stands
upright and the rest folds into tabs.

![The map during a conquest, on a computer](docs/screenshots/desktop.jpg)

Built with Vite + React + TypeScript (strict). No state-management library,
no component library, no CSS framework — plain CSS keeps the bundle small and
every style auditable. The rules engine (`src/engine/`) is pure TypeScript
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
ones are promoted to `src/test/regressions/` and replayed forever.

## Docs

- `docs/rulebook.txt` — transcription of the rulebook the game was built from
- `docs/RULES.md` — implementation-ready rules spec (also rendered in-app)
- `docs/ASSUMPTIONS.md` — every rules judgment call, for auditing
- `docs/TEST_PLAN.md` — what the tests assert

## Architecture

```
src/engine/   pure rules: types, maps, setup, actions, scoring, rng, visibility
src/bots/     evaluation + one-ply heuristic chooser (consumes masked state)
src/online/   online games: messages, and the room that referees a game
src/server/   Cloudflare Worker that connects rooms to the network and storage
src/ui/       React components only — no rules logic, dispatches engine actions
src/test/     rule-cluster unit tests, self-play harness, Playwright e2e
```

`applyAction` is the only way state changes; `getLegalActions` is the single
source of legality; the whole game is a pure function of
`(config, seed, action sequence)`; hidden information (the face-down
Place/Relic deck, opponents' coin totals, stack orders) is masked by
`getVisibleState`, which both the UI and the bots consume.

## Art credits

- Race portraits, monsters, figures, terrain and the start screen are original
  drawings in `src/ui/art/`. `node scripts/make-icons.mjs` renders the app icons
  from them.
- Power, relic and interface icons are from [game-icons.net](https://game-icons.net)
  by Lorc, Delapouite and contributors, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
  The start screen carries the same credit; keep it there.
- Fonts: Skranji and Alegreya Sans, both under the SIL Open Font License
  (license texts in `src/ui/fonts/`).
