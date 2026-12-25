// The picture and lettering each game shows on the main page.

import * as brass from '../games/brass/Cover';
import * as moonwrack from '../games/moonwrack/Cover';
import * as sierra from '../games/sierra/Cover';
import * as smallworld from '../games/smallworld/cover/Cover';
import * as tickingpost from '../games/tickingpost/Cover';
import type { GameCover } from 'gato-manoso-template/home/Home';
import type { GameId } from '../catalog';

export const COVERS: Record<GameId, GameCover> = {
  smallworld,
  brass,
  sierra,
  moonwrack,
  tickingpost,
};
