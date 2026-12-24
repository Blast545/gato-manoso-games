// All fixed facts of the game: industries and their tiles, the cards, the
// merchants, the two markets and the income track. See docs/brass/ASSUMPTIONS.md.

export type Industry = 'cotton' | 'goods' | 'pottery' | 'coal' | 'iron' | 'brewery';
export type Era = 'canal' | 'rail';

export const INDUSTRIES: readonly Industry[] = [
  'cotton',
  'goods',
  'pottery',
  'coal',
  'iron',
  'brewery',
];

export const INDUSTRY_NAMES: Record<Industry, string> = {
  cotton: 'Cotton mill',
  goods: 'Manufacturer',
  pottery: 'Pottery',
  coal: 'Coal mine',
  iron: 'Iron works',
  brewery: 'Brewery',
};

/** Industries that turn over by selling; the others when their stock runs out. */
export const SELLABLE: readonly Industry[] = ['cotton', 'goods', 'pottery'];

export interface TileSpec {
  count: number;
  cost: number;
  coal: number;
  iron: number;
  /** Beer needed to sell it. */
  beer: number;
  vp: number;
  /** Steps on the income track when it turns over. */
  income: number;
  /** Points it gives to each link that touches its town. */
  links: number;
  /** Cubes it starts with (coal and iron). */
  stock: number;
  /** Only buildable in this era. */
  only: Era | null;
  /** Shows the light bulb: cannot be removed by developing. */
  fixed: boolean;
}

type Row = [
  count: number,
  cost: number,
  coal: number,
  iron: number,
  beer: number,
  vp: number,
  income: number,
  links: number,
  stock?: number,
  special?: Era | 'fixed' | 'fixedRail',
];

function specs(rows: Row[]): readonly TileSpec[] {
  return rows.map(([count, cost, coal, iron, beer, vp, income, links, stock = 0, special]) => ({
    count,
    cost,
    coal,
    iron,
    beer,
    vp,
    income,
    links,
    stock,
    only: special === 'canal' || special === 'rail' ? special : special === 'fixedRail' ? 'rail' : null,
    fixed: special === 'fixed' || special === 'fixedRail',
  }));
}

/** Index 0 is level 1. */
export const TILES: Record<Industry, readonly TileSpec[]> = {
  cotton: specs([
    [3, 12, 0, 0, 1, 5, 5, 1, 0, 'canal'],
    [2, 14, 1, 0, 1, 5, 4, 2],
    [3, 16, 1, 1, 1, 9, 3, 1],
    [3, 18, 1, 1, 1, 12, 2, 1],
  ]),
  goods: specs([
    [1, 8, 1, 0, 1, 3, 5, 2, 0, 'canal'],
    [2, 10, 0, 1, 1, 5, 1, 1],
    [1, 12, 2, 0, 0, 4, 4, 0],
    [1, 8, 0, 1, 1, 3, 6, 1],
    [2, 16, 1, 0, 2, 8, 2, 2],
    [1, 20, 0, 0, 1, 7, 6, 1],
    [1, 16, 1, 1, 0, 9, 4, 0],
    [2, 20, 0, 2, 1, 11, 1, 1],
  ]),
  pottery: specs([
    [1, 17, 0, 1, 1, 10, 5, 1, 0, 'fixed'],
    [1, 0, 1, 0, 1, 1, 1, 1],
    [1, 22, 2, 0, 2, 11, 5, 1, 0, 'fixed'],
    [1, 0, 1, 0, 1, 1, 1, 1],
    [1, 24, 2, 0, 2, 20, 5, 1, 0, 'rail'],
  ]),
  coal: specs([
    [1, 5, 0, 0, 0, 1, 4, 2, 2, 'canal'],
    [2, 7, 0, 0, 0, 2, 7, 1, 3],
    [2, 8, 0, 1, 0, 3, 6, 1, 4],
    [2, 10, 0, 1, 0, 4, 5, 1, 5],
  ]),
  iron: specs([
    [1, 5, 1, 0, 0, 3, 3, 1, 4, 'canal'],
    [1, 7, 1, 0, 0, 5, 3, 1, 4],
    [1, 9, 1, 0, 0, 7, 2, 1, 5],
    [1, 12, 1, 0, 0, 9, 1, 1, 6],
  ]),
  brewery: specs([
    [2, 5, 0, 1, 0, 4, 4, 2, 0, 'canal'],
    [2, 7, 0, 1, 0, 5, 5, 2],
    [2, 9, 0, 1, 0, 7, 5, 2],
    [1, 9, 0, 1, 0, 10, 5, 2, 0, 'rail'],
  ]),
};

export function tileSpec(industry: Industry, level: number): TileSpec {
  const spec = TILES[industry][level - 1];
  if (!spec) throw new Error(`no level ${level} ${industry}`);
  return spec;
}

/** Barrels a new brewery holds. */
export const BREWERY_BEER: Record<Era, number> = { canal: 1, rail: 2 };

// ------------------------------------------------------------------- cards

export type Town =
  | 'belper'
  | 'derby'
  | 'leek'
  | 'stoke'
  | 'stone'
  | 'uttoxeter'
  | 'stafford'
  | 'burton'
  | 'cannock'
  | 'tamworth'
  | 'walsall'
  | 'coalbrookdale'
  | 'dudley'
  | 'kidderminster'
  | 'wolverhampton'
  | 'worcester'
  | 'birmingham'
  | 'coventry'
  | 'nuneaton'
  | 'redditch';

export type IndustryCard = 'ironCard' | 'coalCard' | 'makersCard' | 'potteryCard' | 'breweryCard';
export type CardId = Town | IndustryCard | 'wildTown' | 'wildIndustry';

/** Copies in the deck with 2, 3 and 4 players. */
export const DECK: Record<Town | IndustryCard, readonly [number, number, number]> = {
  belper: [0, 0, 2],
  derby: [0, 0, 3],
  leek: [0, 2, 2],
  stoke: [0, 3, 3],
  stone: [0, 2, 2],
  uttoxeter: [0, 1, 2],
  stafford: [2, 2, 2],
  burton: [2, 2, 2],
  cannock: [2, 2, 2],
  tamworth: [1, 1, 1],
  walsall: [1, 1, 1],
  coalbrookdale: [3, 3, 3],
  dudley: [2, 2, 2],
  kidderminster: [2, 2, 2],
  wolverhampton: [2, 2, 2],
  worcester: [2, 2, 2],
  birmingham: [3, 3, 3],
  coventry: [3, 3, 3],
  nuneaton: [1, 1, 1],
  redditch: [1, 1, 1],
  ironCard: [4, 4, 4],
  coalCard: [2, 2, 3],
  makersCard: [0, 6, 8],
  potteryCard: [2, 2, 3],
  breweryCard: [5, 5, 5],
};

/** What each industry card lets you build. */
export const CARD_INDUSTRIES: Record<IndustryCard, readonly Industry[]> = {
  ironCard: ['iron'],
  coalCard: ['coal'],
  makersCard: ['cotton', 'goods'],
  potteryCard: ['pottery'],
  breweryCard: ['brewery'],
};

export const isWild = (card: CardId): boolean => card === 'wildTown' || card === 'wildIndustry';
export const isIndustryCard = (card: CardId): card is IndustryCard => card in CARD_INDUSTRIES;

export const HAND_SIZE = 8;
export const START_MONEY = 17;
export const LINKS_EACH = 14;
/** Rounds per era with 2, 3 and 4 players. */
export const ROUNDS: Record<number, number> = { 2: 10, 3: 9, 4: 8 };

// --------------------------------------------------------------- merchants

export type MerchantTown = 'warrington' | 'nottingham' | 'shrewsbury' | 'oxford' | 'gloucester';

/** What a merchant tile buys; 'all' buys all three, 'none' is a blank tile. */
export type Demand = 'cotton' | 'goods' | 'pottery' | 'all' | 'none';

/** Merchant tiles, with the smallest number of players each is used with. */
export const MERCHANT_TILES: readonly { demand: Demand; from: number }[] = [
  { demand: 'all', from: 2 },
  { demand: 'goods', from: 2 },
  { demand: 'cotton', from: 2 },
  { demand: 'none', from: 2 },
  { demand: 'none', from: 2 },
  { demand: 'pottery', from: 3 },
  { demand: 'none', from: 3 },
  { demand: 'goods', from: 4 },
  { demand: 'cotton', from: 4 },
];

export type Bonus = 'vp4' | 'vp3' | 'money5' | 'income2' | 'develop';

export const MERCHANT_TOWNS: Record<MerchantTown, { spaces: number; from: number; bonus: Bonus }> = {
  shrewsbury: { spaces: 1, from: 2, bonus: 'vp4' },
  gloucester: { spaces: 2, from: 2, bonus: 'develop' },
  oxford: { spaces: 2, from: 2, bonus: 'income2' },
  warrington: { spaces: 2, from: 3, bonus: 'money5' },
  nottingham: { spaces: 2, from: 4, bonus: 'vp3' },
};

/** Points a merchant town gives to each link that touches it. */
export const MERCHANT_LINKS = 2;

export const buys = (demand: Demand, industry: Industry): boolean =>
  demand === 'all' ? SELLABLE.includes(industry) : demand === industry;

// ----------------------------------------------------------------- markets

export type Cube = 'coal' | 'iron';

/** Two spaces at each price from 1 up; an empty market sells at one more. */
export const MARKETS: Record<Cube, { size: number; start: number; empty: number }> = {
  coal: { size: 14, start: 13, empty: 8 },
  iron: { size: 10, start: 8, empty: 6 },
};

/** Price of the next cube to buy when `cubes` are left. */
export function buyPrice(cube: Cube, cubes: number): number {
  const { size, empty } = MARKETS[cube];
  return cubes === 0 ? empty : Math.floor((size - cubes) / 2) + 1;
}

/** What the next cube sold into the market earns, or null when it is full. */
export function sellPrice(cube: Cube, cubes: number): number | null {
  const { size } = MARKETS[cube];
  return cubes >= size ? null : Math.floor((size - cubes - 1) / 2) + 1;
}

// ------------------------------------------------------------------ income

export const INCOME_START = 10;
export const INCOME_MAX = 99;

/** Income in pounds for a space (0-99) of the track. */
export function incomeLevel(space: number): number {
  if (space <= 10) return space - 10;
  if (space <= 30) return Math.ceil((space - 10) / 2);
  if (space <= 60) return 10 + Math.ceil((space - 30) / 3);
  if (space <= 96) return 20 + Math.ceil((space - 60) / 4);
  return 30;
}

/** The highest space of an income level: where a loan puts the marker. */
export function topSpace(level: number): number {
  if (level <= 0) return level + 10;
  if (level <= 10) return 10 + level * 2;
  if (level <= 20) return 30 + (level - 10) * 3;
  if (level <= 29) return 60 + (level - 20) * 4;
  return INCOME_MAX;
}
