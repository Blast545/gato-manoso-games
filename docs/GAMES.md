# Several games, one site

The site is one Cloudflare Worker with one page per game: the main page at `/`,
Small World Underground at `/smallworld/`, and so on. A game is a folder of its
own; the lobby, saving, bots' turns and undo are shared.

| Folder | Holds |
| --- | --- |
| `src/games/<id>/` | one game: `engine/`, `bots/`, `ui/`, `test/`, `rules.ts`, `main.tsx` |
| `src/shared/` | the catalog, the lobby, the solo store, base styles |
| `src/home/` | the main page |
| `src/server/` | the Worker |
| `<id>/index.html` | the game's page; Vite finds it by itself |
| `public/<id>/`, `docs/<id>/` | its icons and manifest, its rules and rulings |

Games may import from `shared/`. `shared/` never imports a game; only
`src/home/covers.ts` and `src/server/rules.ts` know them all.

## Add a game

1. Write the engine, and describe it to the shared code as a `GameRules` object
   (`src/shared/rules.ts`) in `src/games/<id>/rules.ts`. Positions are plain JSON.
   `view` hides what a seat may not see and must never contain the seed.
2. Fill in `GameUi` (`src/shared/ui/gameUi.ts`) and pass it to `GameApp` in
   `src/games/<id>/main.tsx`. Import `shared/ui/base.css` first, then the game's
   own styles, which set the colors by overriding its variables.
3. Copy `smallworld/index.html` and `public/smallworld/` and adapt them.
4. Register it: an entry in `GAMES` (`src/shared/catalog.ts`), its rules in
   `src/server/rules.ts`, its cover in `src/home/covers.ts`, and its page in
   `PAGES` in `public/sw.js` (raise `CACHE` there too). TypeScript asks for all
   but the last.

`UPCOMING` in the catalog lists games the main page announces before they work.
Storage keys start with the game's name; Small World's start with `swu-`.
