// Every game on this site, in the order of the main page. The game server only
// opens rooms for these. Adding a game: see docs/GAMES.md.

import type { Catalog } from 'gato-manoso-template/catalog';
import { info as smallworld } from './games/smallworld/info';
import { info as brass } from './games/brass/info';
import { info as sierra } from './games/sierra/info';
import { info as moonwrack } from './games/moonwrack/info';
import { info as tickingpost } from './games/tickingpost/info';

export const SITE_TITLE = 'Gato Mañoso Games';

export const GAMES = {
  smallworld,
  brass,
  sierra,
  moonwrack,
  tickingpost,
} as const satisfies Catalog;

export type GameId = keyof typeof GAMES;
