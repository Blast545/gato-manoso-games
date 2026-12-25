# Several games, one site

The site is one Cloudflare Worker with one page per game: the main page at `/`,
Small World Underground at `/smallworld/`, and so on. A game is a folder of its
own; the lobby, saving, bots' turns and undo are shared.

The shared code is a package of its own, installed from
[gato-manoso-template](https://github.com/blast545/gato-manoso-template).

| Folder | Holds |
| --- | --- |
| `src/games/<id>/` | one game: `info.ts`, `engine/`, `bots/`, `ui/`, `test/`, `rules.ts`, `main.tsx` |
| `<id>/index.html` | the game's page; the build finds it by itself |
| `public/<id>/`, `docs/<id>/` | its icons and manifest, its rules and rulings |
| `src/catalog.ts`, `src/home/covers.ts`, `src/server/rules.ts` | the lists that name every game |
| `src/home/main.tsx`, `src/server/worker.ts` | this site's main page and Worker, made from the shared ones |

A game imports only its own files, `gato-manoso-template/…`, and installed packages.

## Add a game

Either start here with `npm run games -- new <id> "<Title>"`, or bring over one that was made
in a clone of the template with `npm run games -- take <folder> <id>`. Both fill in the three
lists. The template's `docs/NEW-GAME.md` (also in `node_modules/gato-manoso-template/`) leads
through the rest.

Storage keys start with the game's name; Small World's start with `swu-`.

## Change what the games share

The shared code is changed in the template, not here. `package.json` names one commit of it, so
nothing changes on this site until someone raises that:

```bash
npm install https://codeload.github.com/blast545/gato-manoso-template/tar.gz/<commit>
```

To try a change before it is merged there, run `npm pack` in a clone of the template and
`npm install --no-save <the .tgz file>` here.
