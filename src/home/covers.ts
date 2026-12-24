// The picture and lettering each game shows on the main page.

import type { ComponentType } from 'react';
import * as brass from '../games/brass/Cover';
import * as moonwrack from '../games/moonwrack/Cover';
import * as sierra from '../games/sierra/Cover';
import * as smallworld from '../games/smallworld/cover/Cover';
import * as strandline from '../games/strandline/Cover';
import * as tickingpost from '../games/tickingpost/Cover';
import type { GameId } from '../shared/catalog';

interface GameCover {
  Cover: ComponentType;
  CoverTitle: ComponentType;
}

export const COVERS: Record<GameId, GameCover> = {
  smallworld,
  brass,
  sierra,
  moonwrack,
  tickingpost,
  strandline,
};
