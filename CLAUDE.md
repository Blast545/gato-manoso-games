# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A site with several digital board games. **Small World Underground** (base game, 2–5 players) is complete: one human plus 1–4 heuristic bots, playable offline as an installable PWA, or online with friends on their own devices (Cloudflare Worker, see `docs/ONLINE.md`). **Brass: Birmingham** (2–4 players) works the same way, and so does **Sierra Mansa** (1–4 players), an original wildlife tile puzzle, **Moonwrack** (2–4 players), an original card game, and **Strandline** (1–4 players), an original tide pool puzzle. The games share the lobby, saving and hosting: **read `docs/GAMES.md` before adding or moving anything between games.** Vite + React 19 + TypeScript (strict). No state-management library, no component library, no CSS framework — plain CSS, and a pure-TypeScript rules engine per game with zero UI dependencies that also runs headless in Node.

## Commands

```bash
npm run dev              # local dev server
npm run dev -- --host    # expose on LAN (open on a phone, Add to Home Screen)
npm run build            # tsc -b (all project refs) + vite build
npm run preview -- --host

npm run online           # build + app and game server together on :8787 (wrangler)
npm run dev:server       # game server only; `npm run dev` proxies /api to it

npm run typecheck        # tsc -b --force
npm run lint             # eslint .
npm run test             # vitest run — full suite incl. the self-play battery
npm run selfplay         # just Small World's selfplay.test.ts (2000 random + 500 bot games)
npm run e2e              # playwright (builds+previews first via webServer)
npm run verify           # typecheck → lint → test → build → e2e, in order
```

Run one Vitest file / test:

```bash
npx vitest run src/games/smallworld/test/rules/conquest.test.ts
npx vitest run src/games/smallworld/test/rules/conquest.test.ts -t 'name substring'
```

The self-play test is slow (thousands of full games); when iterating on the engine, run the relevant `test/rules/*.test.ts` cluster first, then the full suite before finishing.

## Architecture

```
src/games/smallworld/
  engine/     pure rules — no UI, no React, runs in Node
  bots/       one-ply heuristic chooser + weighted evaluation (consumes masked state)
  ui/         React components only — no rules logic, dispatches engine actions
  test/       rule-cluster unit tests, self-play harness, invariants, Playwright e2e
  rules.ts    the game as the shared code sees it (GameRules)
src/games/brass/   Brass: Birmingham, same folders; see "Brass" below
src/games/sierra/  Sierra Mansa, same folders; see "Sierra Mansa" below
src/games/moonwrack/   Moonwrack, same folders; see "Moonwrack" below
src/games/tickingpost/   The Ticking Post, our own cooperative game; see below
src/games/strandline/   Strandline, same folders; see "Strandline" below
src/shared/
  catalog.ts  every game: title, address, storage keys
  rules.ts    GameRules, the contract each game fulfils
  online/     message types and the Room that referees one table of any game
  ui/         GameApp (a game's page), solo store, lobby, dialogs, base.css
src/home/     the main page
src/server/   Cloudflare Worker + Durable Object around Room (sockets, storage, alarms)
docs/         GAMES.md, ONLINE.md, and per game the rulebook, rules spec, assumptions, test plan
```

`shared/` never imports a game. Live sites have saved games, open rooms and shared links: storage keys, `SavedRoom` and room addresses must keep working.

### Brass

- `engine/data.ts` and `engine/map.ts` hold every fact (tiles, cards, routes); `docs/brass/ASSUMPTIONS.md` has the rulings `[B#]` and which facts are not yet checked against a printed copy.
- `engine/actions.ts`: an action is split into steps (`state.steps`). The engine settles a step that has one outcome and waits for a `take` or `gift` when there is a choice; `followUp` offers the second railway, tile or sale. A turn ends only with `endTurn`, so all of it can be undone.
- `ui/plan.ts` turns taps into an action by filtering the legal ones; do not add legality to the components.
- The pictures in `src/games/brass/art/` are rendered by `scripts/brass-art/` (see its README). After moving a town or route in `ui/mapLayout.ts`, render the land again; list new pictures in `brass/index.html` so they work offline.
- Tests: `npx vitest run src/games/brass`, `npx playwright test src/games/brass`.

### Sierra Mansa

- Our own design: names, goals, numbers, wording and art are original and must stay so. `docs/sierra/RULES.md` is the spec.
- `engine/scoring.ts` holds the fifteen goals. A goal's `text` is what players read, and its `example` is drawn in the game and tested, so change the three together.
- `ui/laying.ts` turns taps into a placement by filtering the legal ones. The points shown on the map come from `gain` in `engine/actions.ts`.
- `engine/legacy.ts` keeps games playable that began before every piece was a triangle: they have their own pieces and, where `state.edition` is 1, the earlier rules. `rules.ts` brings stored positions up to date.
- Tests: `npx vitest run src/games/sierra`, `npx playwright test src/games/sierra`.

### Moonwrack

- Every card is data in `engine/data.ts`: the engine carries it out and `ui/Effects.tsx` words it from the same fields. A new kind of effect needs both, and a value in `bots/evaluate.ts`.
- `docs/moonwrack/RULES.md` has the rules and rulings `[M#]`. A turn is one action, so there is no undo; `ui/CardDialog.tsx` confirms each action instead.
- A storm waits in `state.storm` while its victims answer, so `chooser` may be someone whose turn it is not.
- Curio pictures come from `scripts/make-moonwrack-icons.mjs`; landmarks and wreckers are drawn in `ui/art/`.
- Tests: `npx vitest run src/games/moonwrack`, `npx playwright test src/games/moonwrack`.

### The Ticking Post

- An original game: keep names, parcels, wording and art our own. Exact rules and rulings `[T#]`: `docs/tickingpost/RULES.md`.
- `getVisibleState` sets hidden cogs to 0, so a view cannot be played on. `Game.tsx` masks the solo game's state itself.
- `engine/deduce.ts` counts every possible deal exactly; bots and the pencil marks use it. A new kind of clue must be added there, and to the by-hand comparison in `test/rules.test.ts`.
- `minutes` in `engine/data.ts` come from `test/tune.ts`. Run it again after changing rules, tools or bots.

### Strandline

- An original game, unlike Sierra Mansa on purpose: keep names, numbers, wording and art our own. `docs/strandline/RULES.md` is the spec.
- `engine/shore.ts` finds pools; a mouth against rock or the edge is blocked, not open. `engine/scoring.ts` holds the creatures' goals and the tide cards: a `text` is what players read and its `example` is drawn and tested, so change the three together.
- `state.tiles` and `state.creatures` are the strandline by position: tile i touches creatures i and i + 1 (`costOf`).
- Today's tide is only a seed made of the date, in `ui/NewGame.tsx`; changing the setup or the pieces changes it for everyone.
- Tests: `npx vitest run src/games/strandline`, `npx playwright test src/games/strandline`.

The sections below describe Small World; paths like `src/engine/` mean `src/games/smallworld/engine/`.

### Core invariants — do not violate these

- **`applyAction(state, action)` is the only way state changes**, and it never mutates its input (it `cloneState`s first). `getLegalActions(state)` is the single source of truth for legality. Both live in `src/engine/actions.ts` (~1800 lines, the heart of the engine).
- **The whole game is a pure function of `(config, seed, action sequence)`.** All randomness flows through a seeded PRNG (`src/engine/rng.ts`, mulberry32) whose `RngState` is a plain number stored *inside* `GameState`. Every random event consumes and returns RNG state explicitly. Never call `Math.random()` in the engine or bots.
- **Persistence and resume replay the action log** — the localStorage save (`src/shared/ui/useSoloGame.ts`) is `{ config, actions, reasons }`, and loading re-runs `applyAction` from the initial state. Because of this, any change to action semantics can invalidate old saves; the self-play determinism replay (below) guards against accidental non-determinism.
- **Hidden information is masked by `getVisibleState(state, playerId)`** (`src/engine/visibility.ts`). Both the UI and the bots consume *only* the masked state, never raw `GameState`. It replaces the face-down Place/Relic deck, sub-top stack orders, and opponents' coin totals with deterministic canonical stand-ins, and re-seeds RNG so future rolls aren't predictable — the masked state is still a fully-playable `GameState`, so bots can `applyAction` on it for lookahead without seeing the truth.

### Data & state model

- `src/engine/data.ts` — all static content: 15 races, 21 powers, 15 places/relics, terrains, token supplies, plus player-facing one-line help strings. IDs here (`RaceId`, `PowerId`, `MarkerId`, `Terrain`) are string-literal unions used everywhere.
- `src/engine/types.ts` — `GameState`, the `Action` union (every legal move is one variant), `Phase`, and `TurnFlags` (a large per-turn bookkeeping record for once-per-turn relic/power uses). Read this first to understand the state shape.
- `src/engine/maps.ts` + `setup.ts` — four original maps (one per player count; geography is *not* the printed geography, see [A3]) and `createInitialState`. Region adjacency/terrain live in the map; live occupancy lives in `GameState.regions`.
- `src/engine/undo.ts` — which of the player's moves can still be taken back. `useSoloGame.goBack` returns to one of those positions and cuts the saved action log to match ([A65]).
- `src/engine/table.ts` — `play`/`rewind` on a game in progress (state, log with bot reasons, trail); shared by `useSoloGame` and the online `Room`.
- `src/engine/queries.ts` — pure derived queries (reachability, conquest cost/budget, marker/figure lookup, immunity). `src/engine/scoring.ts` — end-of-turn scoring, terminality, final scores.

### UI map

- `Game.tsx` owns screen state and turns taps into engine actions; `Controls.tsx` is the command bar, `Draft.tsx` the race cards, `Players.tsx` the player panels, `RegionCard.tsx` the plain-language region details.
- `Board.tsx` draws the map from `mapGeometry.ts`, which turns the cell grid into organic outlines. Neighbors must share identical borders, so every smoothing step depends on the border, never on the region being drawn. `test/ui.test.ts` checks this for all maps in both orientations.
- `src/ui/art/` holds the drawings. `iconPaths.ts` is generated by `scripts/make-game-icons.mjs` (game-icons.net, CC BY 3.0: the credit on the start screen must stay).
- Desktop layout starts at 1000x560. That query is written in `useWide.ts`, `app.css` and `shared/ui/base.css`; change them together.
- Engine region ids count from 0, but players see them from 1. Always print them with `regionLabel`.

### Online games

- The server holds the real `GameState`; `Room.gameView` sends each device only what the game's `rules.view` returns for its seat: `getVisibleState` with the seed removed. Never send raw state, seeds or seat tokens.
- `Room` (`src/shared/online/room.ts`) must stay free of sockets, storage and Cloudflare types so Vitest can run it. A client's action is only compared with the legal actions, never applied as sent.
- Rooms are stored as a position plus the moves since, not as an action log, so rule changes do not break running games. Changing the shape of `GameState` or `SavedRoom` still does: handle old rooms, and raise `PROTOCOL` when messages change.
- `useOnlineGame` offers the same `TableStore` as `useSoloGame`, so `Game.tsx` serves both; online extras come in through its `online` prop.

### Rules judgment calls

The rulebook is ambiguous, self-contradictory, or unextractable in many places. **Every ruling adopted is documented in `docs/smallworld/ASSUMPTIONS.md` as `[A#]`** and referenced from code comments and `docs/smallworld/RULES.md`. When touching rules logic, check for a governing `[A#]` first, and if you make a new judgment call, add one. `docs/smallworld/RULES.md` is the implementation-ready spec (also rendered in-app via `src/ui/Rules.tsx`); `docs/smallworld/TEST_PLAN.md` says what the tests assert.

## Testing model

- **Rule-cluster unit tests**: `test/rules/*.test.ts` (conquest, decline, powers, combos, scoring, markers, races, setup, visibility). Helpers in `test/rules/helpers.ts`.
- **Self-play battery** (`test/selfplay.test.ts` + `selfplay.ts`): 2000 random-legal-action games + 500 all-bot games across all player counts. Every step is checked against `test/invariants.ts` (token/monster/banner conservation, occupancy consistency, unique markers/figures, etc.), and every finished game is **replayed and fingerprinted** to prove determinism.
- **Failure → regression flow**: a self-play failure dumps `{ playerCount, seed, mode, error, actions }` to `selfplay-failures/` (gitignored). Once the underlying bug is fixed, move the JSON to `test/regressions/` — the regression test re-runs every fixture's seed forever.
- **E2E**: `test/e2e/game.spec.ts`, Playwright on an emulated iPhone 12 viewport (Chromium — WebKit isn't available here), against the production build served by `wrangler dev`. `online.spec.ts` plays online games with one browser context per friend. `game.spec.ts` plays a full game to a winner, then tests offline relaunch and resume-from-save.

## Conventions that will bite you

- **Strict TS everywhere**, including `noUncheckedIndexedAccess` (array access is `T | undefined` — hence the `must()`/guard helpers in the engine), `exactOptionalPropertyTypes`, and `verbatimModuleSyntax` (**use `import type` for type-only imports** or the build fails).
- **ESLint**: `@typescript-eslint/no-explicit-any` is an **error**, `ban-ts-comment` is an error, and `no-console` allows only `console.error`. Don't reach for `any` or `@ts-ignore`.
- **The UI must contain no rules logic** — components dispatch `Action`s and render `GameState`; all legality/effects belong in the engine. Bots must never throw (they fall back to the first legal action) and must never see unmasked state.
- `GameState` is JSON-safe by construction (`cloneState` deep-copies field by field, and `stateFingerprint` is `JSON.stringify`). Keep it serializable — no `Map`/`Set`/class instances in state (those appear only in transient scoring/query return values).
- Four tsconfig project refs: `tsconfig.app.json` (app, excludes `test` folders and `src/server`), `tsconfig.test.json` (includes tests + node types), `tsconfig.server.json` (Worker, Cloudflare types instead of DOM), `tsconfig.node.json` (vite/playwright config). `npm run build` builds them all.
