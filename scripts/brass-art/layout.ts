// Prints where the game draws towns, routes and markets, for land.py.
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MARKET_BOX,
  PLACES,
  ROUTE_SHAPES,
  isMerchant,
  townBox,
} from '../../src/games/brass/ui/mapLayout';

process.stdout.write(
  JSON.stringify({
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    market: MARKET_BOX,
    towns: PLACES.map((id) => ({ id, merchant: isMerchant(id), farm: id.endsWith('Farm'), ...townBox(id) })),
    routes: [...ROUTE_SHAPES.values()].map((r) => r.d),
  }),
);
