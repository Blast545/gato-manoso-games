// The map: towns with their building spaces, and the canals and railways that
// can join them. Positions for drawing live in the UI.

import type { Era, Industry, MerchantTown, Town } from './data';

/** The two nameless breweries in the countryside. */
export type Farm = 'northFarm' | 'southFarm';
export type BuildPlace = Town | Farm;
export type Place = BuildPlace | MerchantTown;

/** The spaces of each town, with the industries each accepts. */
export const SPACES: Record<BuildPlace, readonly (readonly Industry[])[]> = {
  belper: [['cotton', 'goods'], ['coal'], ['pottery']],
  derby: [['cotton', 'brewery'], ['cotton', 'goods'], ['iron']],
  leek: [
    ['cotton', 'goods'],
    ['cotton', 'coal'],
  ],
  stoke: [['cotton', 'goods'], ['pottery', 'iron'], ['goods']],
  stone: [
    ['cotton', 'brewery'],
    ['goods', 'coal'],
  ],
  uttoxeter: [
    ['goods', 'brewery'],
    ['cotton', 'brewery'],
  ],
  stafford: [['goods', 'brewery'], ['pottery']],
  burton: [['goods', 'coal'], ['brewery']],
  cannock: [['goods', 'coal'], ['coal']],
  tamworth: [
    ['cotton', 'coal'],
    ['cotton', 'coal'],
  ],
  walsall: [
    ['iron', 'goods'],
    ['goods', 'brewery'],
  ],
  coalbrookdale: [['iron', 'brewery'], ['iron'], ['coal']],
  dudley: [['coal'], ['iron']],
  kidderminster: [['cotton', 'coal'], ['cotton']],
  wolverhampton: [['goods'], ['goods', 'coal']],
  worcester: [['cotton'], ['cotton']],
  birmingham: [['cotton', 'goods'], ['goods'], ['iron'], ['goods']],
  coventry: [['pottery'], ['goods', 'coal'], ['iron', 'goods']],
  nuneaton: [
    ['goods', 'brewery'],
    ['cotton', 'coal'],
  ],
  redditch: [['goods', 'coal'], ['iron']],
  northFarm: [['brewery']],
  southFarm: [['brewery']],
};

export const PLACE_NAMES: Record<Place, string> = {
  belper: 'Belper',
  derby: 'Derby',
  leek: 'Leek',
  stoke: 'Stoke-on-Trent',
  stone: 'Stone',
  uttoxeter: 'Uttoxeter',
  stafford: 'Stafford',
  burton: 'Burton-on-Trent',
  cannock: 'Cannock',
  tamworth: 'Tamworth',
  walsall: 'Walsall',
  coalbrookdale: 'Coalbrookdale',
  dudley: 'Dudley',
  kidderminster: 'Kidderminster',
  wolverhampton: 'Wolverhampton',
  worcester: 'Worcester',
  birmingham: 'Birmingham',
  coventry: 'Coventry',
  nuneaton: 'Nuneaton',
  redditch: 'Redditch',
  northFarm: 'Cannock farm brewery',
  southFarm: 'Severn farm brewery',
  warrington: 'Warrington',
  nottingham: 'Nottingham',
  shrewsbury: 'Shrewsbury',
  oxford: 'Oxford',
  gloucester: 'Gloucester',
};

export interface Route {
  id: string;
  ends: readonly Place[];
  eras: readonly Era[];
}

const both: readonly Era[] = ['canal', 'rail'];
const rail: readonly Era[] = ['rail'];
const canal: readonly Era[] = ['canal'];

const route = (eras: readonly Era[], ...ends: Place[]): Route => ({ id: ends.join('-'), ends, eras });

export const ROUTES: readonly Route[] = [
  route(both, 'belper', 'derby'),
  route(rail, 'belper', 'leek'),
  route(both, 'derby', 'nottingham'),
  route(rail, 'derby', 'uttoxeter'),
  route(both, 'derby', 'burton'),
  route(both, 'leek', 'stoke'),
  route(both, 'stoke', 'warrington'),
  route(both, 'stoke', 'stone'),
  route(both, 'stone', 'stafford'),
  route(rail, 'stone', 'uttoxeter'),
  route(both, 'stone', 'burton'),
  route(both, 'stafford', 'cannock'),
  route(both, 'cannock', 'northFarm'),
  route(both, 'cannock', 'walsall'),
  route(both, 'cannock', 'wolverhampton'),
  route(rail, 'cannock', 'burton'),
  route(both, 'burton', 'tamworth'),
  route(canal, 'burton', 'walsall'),
  route(both, 'walsall', 'wolverhampton'),
  route(rail, 'walsall', 'tamworth'),
  route(both, 'walsall', 'birmingham'),
  route(both, 'wolverhampton', 'coalbrookdale'),
  route(both, 'wolverhampton', 'dudley'),
  route(both, 'coalbrookdale', 'shrewsbury'),
  route(both, 'coalbrookdale', 'kidderminster'),
  route(both, 'kidderminster', 'dudley'),
  // One link serves both towns and the brewery beside it.
  route(both, 'kidderminster', 'worcester', 'southFarm'),
  route(both, 'worcester', 'gloucester'),
  route(both, 'worcester', 'birmingham'),
  route(both, 'dudley', 'birmingham'),
  route(both, 'birmingham', 'tamworth'),
  route(rail, 'birmingham', 'nuneaton'),
  route(both, 'birmingham', 'coventry'),
  route(rail, 'birmingham', 'redditch'),
  route(both, 'birmingham', 'oxford'),
  route(both, 'redditch', 'oxford'),
  route(both, 'redditch', 'gloucester'),
  route(both, 'tamworth', 'nuneaton'),
  route(rail, 'nuneaton', 'coventry'),
];

export const ROUTE_BY_ID: ReadonlyMap<string, Route> = new Map(ROUTES.map((r) => [r.id, r]));

export const ROUTES_AT: ReadonlyMap<Place, readonly Route[]> = new Map(
  (Object.keys(PLACE_NAMES) as Place[]).map((p) => [p, ROUTES.filter((r) => r.ends.includes(p))]),
);

export interface Space {
  id: string;
  place: BuildPlace;
  accepts: readonly Industry[];
}

export const ALL_SPACES: readonly Space[] = (Object.keys(SPACES) as BuildPlace[]).flatMap((place) =>
  SPACES[place].map((accepts, i) => ({ id: `${place}.${i}`, place, accepts })),
);

export const SPACE_BY_ID: ReadonlyMap<string, Space> = new Map(ALL_SPACES.map((s) => [s.id, s]));

export const SPACES_AT: ReadonlyMap<Place, readonly Space[]> = new Map(
  (Object.keys(PLACE_NAMES) as Place[]).map((p) => [p, ALL_SPACES.filter((s) => s.place === p)]),
);

export const isFarm = (place: Place): place is Farm => place === 'northFarm' || place === 'southFarm';
