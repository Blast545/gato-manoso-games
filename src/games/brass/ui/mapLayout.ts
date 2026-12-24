// Where everything on the map is drawn, in units of the map's own canvas.

import type { MerchantTown } from '../engine/data';
import { MERCHANT_TOWNS } from '../engine/data';
import { PLACE_NAMES, ROUTES, SPACES } from '../engine/map';
import type { BuildPlace, Place, Route } from '../engine/map';

export const MAP_WIDTH = 1640;
export const MAP_HEIGHT = 1130;
export const SLOT = 72;
const GAP = 5;
const PAD = 7;
/** Height of the name under a town. */
export const LABEL = 28;

const CENTRES: Record<Place, readonly [number, number]> = {
  warrington: [190, 88],
  stoke: [470, 118],
  leek: [820, 80],
  belper: [1180, 82],
  nottingham: [1530, 140],
  derby: [1275, 240],
  uttoxeter: [860, 232],
  stone: [330, 272],
  burton: [1015, 372],
  stafford: [545, 388],
  cannock: [725, 506],
  northFarm: [470, 528],
  tamworth: [1165, 512],
  shrewsbury: [112, 560],
  wolverhampton: [560, 648],
  walsall: [890, 596],
  coalbrookdale: [285, 724],
  nuneaton: [1440, 672],
  dudley: [600, 806],
  birmingham: [1010, 802],
  coventry: [1450, 832],
  kidderminster: [345, 868],
  southFarm: [190, 985],
  worcester: [440, 1052],
  redditch: [985, 1012],
  gloucester: [730, 1048],
  oxford: [1330, 1005],
};

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const columns = (n: number): number => (n === 4 ? 2 : n);

export const isMerchant = (place: Place): place is MerchantTown => place in MERCHANT_TOWNS;

const slotCount = (place: Place): number =>
  isMerchant(place) ? MERCHANT_TOWNS[place].spaces : SPACES[place as BuildPlace].length;

export function townBox(place: Place): Box {
  const n = slotCount(place);
  const cols = columns(n);
  const rows = Math.ceil(n / cols);
  const w = Math.max(cols * SLOT + (cols - 1) * GAP + 2 * PAD, isMerchant(place) ? 163 : 0);
  const h = rows * SLOT + (rows - 1) * GAP + 2 * PAD;
  const [cx, cy] = CENTRES[place];
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Top left corner of each building (or merchant) space of a town. */
export function slotCorners(place: Place): { x: number; y: number }[] {
  const n = slotCount(place);
  const cols = columns(n);
  const box = townBox(place);
  const inner = cols * SLOT + (cols - 1) * GAP;
  const left = box.x + (box.w - inner) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: left + (i % cols) * (SLOT + GAP),
    y: box.y + PAD + Math.floor(i / cols) * (SLOT + GAP),
  }));
}

/** Sideways bend of a route, so that no two run through the same spot. */
const BENDS: Partial<Record<string, number>> = {
  'stone-burton': 34,
  'stone-uttoxeter': -26,
  'derby-uttoxeter': -20,
  'cannock-burton': -26,
  'burton-walsall': 16,
  'walsall-tamworth': 14,
  'worcester-birmingham': 26,
  'birmingham-oxford': -24,
  'redditch-oxford': 22,
  'stoke-warrington': 18,
  'belper-leek': 14,
  'coalbrookdale-kidderminster': 14,
  'dudley-birmingham': 14,
  'birmingham-coventry': 16,
  'birmingham-nuneaton': 12,
  'redditch-gloucester': 14,
};

export interface RouteShape {
  d: string;
  /** Middle of the part that is not covered by a town. */
  mid: { x: number; y: number };
}

const inside = (b: Box, x: number, y: number): boolean =>
  x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + LABEL;

function shape(route: Route): RouteShape {
  const [a, b, farm] = route.ends.map((p) => CENTRES[p]);
  if (!a || !b) throw new Error(`route ${route.id} needs two ends`);
  const bend = BENDS[route.id] ?? 0;
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  const c = [
    (a[0] + b[0]) / 2 - (dy / length) * bend * 2,
    (a[1] + b[1]) / 2 + (dx / length) * bend * 2,
  ] as const;
  const at = (t: number): { x: number; y: number } => ({
    x: (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0],
    y: (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1],
  });
  const boxes = route.ends.map(townBox);
  const open = Array.from({ length: 101 }, (_, i) => at(i / 100)).filter(
    ({ x, y }) => !boxes.some((box) => inside(box, x, y)),
  );
  const mid = open[Math.floor(open.length / 2)] ?? at(0.5);
  let d = `M${a[0]} ${a[1]}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0]} ${b[1]}`;
  // The Severn link has a branch to the brewery beside it.
  if (farm) d += `M${mid.x.toFixed(1)} ${mid.y.toFixed(1)}L${farm[0]} ${farm[1]}`;
  return { d, mid };
}

export const ROUTE_SHAPES: ReadonlyMap<string, RouteShape> = new Map(
  ROUTES.map((r) => [r.id, shape(r)]),
);

export const PLACES = Object.keys(PLACE_NAMES) as Place[];

/** The markets stand in the open country in the east. */
export const MARKET_BOX: Box = { x: 1372, y: 316, w: 250, h: 272 };
