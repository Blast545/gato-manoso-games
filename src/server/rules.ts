// The rules the game server can referee, one entry per game in the catalog.

import { rules as brass } from '../games/brass/rules';
import { rules as smallworld } from '../games/smallworld/rules';
import { rules as tickingpost } from '../games/tickingpost/rules';
import type { GameId } from '../shared/catalog';
import type { GameRules, GameTypes } from '../shared/rules';

export const RULES: Record<GameId, GameRules<GameTypes>> = { smallworld, brass, tickingpost };
