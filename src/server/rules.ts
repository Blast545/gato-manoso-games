// The rules the game server can referee, one entry per game in the catalog.

import { rules as brass } from '../games/brass/rules';
import { rules as moonwrack } from '../games/moonwrack/rules';
import { rules as sierra } from '../games/sierra/rules';
import { rules as smallworld } from '../games/smallworld/rules';
import { rules as tickingpost } from '../games/tickingpost/rules';
import type { GameId } from '../catalog';
import type { GameRules, GameTypes } from 'gato-manoso-template/rules';

export const RULES: Record<GameId, GameRules<GameTypes>> = {
  smallworld,
  brass,
  sierra,
  moonwrack,
  tickingpost,
};
