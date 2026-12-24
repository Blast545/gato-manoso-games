// Turns a map's cell grid into organic cavern shapes. Pure geometry, cached per
// map and orientation. Two neighbours must share exactly the same border, so
// every step is a function of the border itself, never of the region being
// drawn: borders are cut at the points where three or more regions meet, each
// piece is smoothed with its ends fixed, then the whole plane is bent slightly.

import type { GameMap } from '../engine/maps';

export const CELL = 40;
export const MARGIN = 14;

export interface Point {
  x: number;
  y: number;
}

export interface RegionShape {
  path: string;
  /** Roomiest point of the region: where the main piece goes. */
  anchor: Point;
  /** Further spots for relics, figures and scenery, nearest first. */
  slots: Point[];
}

export interface MapShape {
  width: number;
  height: number;
  regions: RegionShape[];
}

const cache = new Map<string, MapShape>();

/** `tall` swaps rows and columns, so wide maps fill a phone held upright. */
export function mapShape(map: GameMap, tall: boolean): MapShape {
  const key = `${map.id}:${tall ? 'tall' : 'wide'}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const cols = tall ? map.rows : map.cols;
  const rows = tall ? map.cols : map.rows;
  const grid: number[] = new Array<number>(cols * rows).fill(-1);
  for (const region of map.regions) {
    for (const cell of region.cells) {
      const r = Math.floor(cell / map.cols);
      const c = cell % map.cols;
      grid[tall ? c * cols + r : r * cols + c] = region.id;
    }
  }
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= cols || y >= rows ? -1 : (grid[y * cols + x] ?? -1);

  const shape: MapShape = {
    width: cols * CELL,
    height: rows * CELL,
    regions: map.regions.map((region) => regionShape(region.id, cols, rows, at)),
  };
  cache.set(key, shape);
  return shape;
}

type CellAt = (x: number, y: number) => number;

function regionShape(id: number, cols: number, rows: number, at: CellAt): RegionShape {
  const loops = traceLoops(id, cols, rows, at).map((loop) => smoothLoop(loop, at).map(bend));
  const path = loops
    .map((loop) => `M${loop.map((p) => `${round(p.x)},${round(p.y)}`).join('L')}Z`)
    .join('');

  const centres: Point[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (at(x, y) === id) centres.push({ x: x + 0.5, y: y + 0.5 });
    }
  }
  const mid = {
    x: centres.reduce((s, p) => s + p.x, 0) / centres.length,
    y: centres.reduce((s, p) => s + p.y, 0) / centres.length,
  };

  // Look around every cell for the point furthest from any border, with a mild
  // pull toward the middle of the region.
  let anchor = bend(centres[0] ?? mid);
  let best = -Infinity;
  for (const c of centres) {
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const lattice = { x: c.x + i * 0.2, y: c.y + j * 0.2 };
        const p = bend(lattice);
        const score =
          clearance(p, loops) - 0.12 * CELL * Math.hypot(lattice.x - mid.x, lattice.y - mid.y);
        if (score > best && inside(p, loops)) {
          best = score;
          anchor = p;
        }
      }
    }
  }
  const slots = centres
    .map(bend)
    .map((p) => ({ p, d: Math.hypot(p.x - anchor.x, p.y - anchor.y) }))
    .filter(({ d }) => d > CELL * 0.62)
    .sort((a, b) => a.d - b.d)
    .map(({ p }) => p);
  return { path, anchor, slots };
}

const round = (n: number): number => Math.round(n * 10) / 10;

/** Gentle, fixed distortion of the whole plane; also scales cells to units. */
function bend(p: Point): Point {
  const { x, y } = p;
  return {
    x: (x + 0.13 * Math.sin(y * 2.1 + x * 0.6) + 0.045 * Math.sin(y * 6.3 + x * 2.2 + 1)) * CELL,
    y: (y + 0.13 * Math.sin(x * 2.3 + y * 0.5 + 2) + 0.045 * Math.sin(x * 5.9 + y * 1.8)) * CELL,
  };
}

/** Boundary loops in unit steps, with the region on the right-hand side. */
function traceLoops(id: number, cols: number, rows: number, at: CellAt): Point[][] {
  const edges = new Map<string, Point[]>();
  const add = (x1: number, y1: number, x2: number, y2: number): void => {
    const key = `${x1},${y1}`;
    edges.set(key, [...(edges.get(key) ?? []), { x: x2, y: y2 }]);
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (at(x, y) !== id) continue;
      if (at(x, y - 1) !== id) add(x, y, x + 1, y);
      if (at(x + 1, y) !== id) add(x + 1, y, x + 1, y + 1);
      if (at(x, y + 1) !== id) add(x + 1, y + 1, x, y + 1);
      if (at(x - 1, y) !== id) add(x, y + 1, x, y);
    }
  }

  const loops: Point[][] = [];
  for (;;) {
    const start = edges.keys().next().value;
    if (start === undefined) return loops;
    const [sx, sy] = start.split(',').map(Number) as [number, number];
    const loop: Point[] = [];
    let cur: Point = { x: sx, y: sy };
    let dir: Point | null = null;
    do {
      loop.push(cur);
      const key = `${cur.x},${cur.y}`;
      const options = edges.get(key) ?? [];
      // Where the region touches itself at a corner, turn right to hug it.
      const from: Point = cur;
      const right: Point | null = dir ? { x: -dir.y, y: dir.x } : null;
      const turn = options.findIndex(
        (o) => right !== null && o.x - from.x === right.x && o.y - from.y === right.y,
      );
      const next = options.splice(Math.max(0, turn), 1)[0];
      if (options.length === 0) edges.delete(key);
      if (!next) break;
      dir = { x: next.x - cur.x, y: next.y - cur.y };
      cur = next;
    } while (cur.x !== sx || cur.y !== sy);
    loops.push(loop);
  }
}

/** Three or more borders meet here, so every region must keep this point. */
function isJunction(p: Point, at: CellAt): boolean {
  const a = at(p.x - 1, p.y - 1);
  const b = at(p.x, p.y - 1);
  const c = at(p.x, p.y);
  const d = at(p.x - 1, p.y);
  return Number(a !== b) + Number(b !== c) + Number(c !== d) + Number(d !== a) >= 3;
}

function smoothLoop(loop: Point[], at: CellAt): Point[] {
  const first = loop.findIndex((p) => isJunction(p, at));
  if (first < 0) return densify([...roundCorners(loop, true)], true);
  const turned = [...loop.slice(first), ...loop.slice(0, first)];
  const out: Point[] = [];
  let piece: Point[] = [];
  for (const p of [...turned, turned[0] as Point]) {
    piece.push(p);
    if (piece.length > 1 && isJunction(p, at)) {
      out.push(...densify(roundCorners(piece, false), false).slice(0, -1));
      piece = [p];
    }
  }
  return out;
}

/** Chaikin corner cutting; open pieces keep both end points. */
function roundCorners(points: Point[], closed: boolean): Point[] {
  let pts = points;
  for (let round = 0; round < 3; round++) {
    const next: Point[] = [];
    const n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p = pts[i] as Point;
      const q = pts[(i + 1) % n] as Point;
      next.push(mix(p, q, 0.25), mix(p, q, 0.75));
    }
    pts = closed ? next : [pts[0] as Point, ...next, pts[n - 1] as Point];
  }
  return pts;
}

/** Add points to long straight runs so that bending curves them. */
function densify(points: Point[], closed: boolean): Point[] {
  const out: Point[] = [];
  const n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = points[i] as Point;
    const q = points[(i + 1) % n] as Point;
    const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 0.2));
    for (let s = 0; s < steps; s++) out.push(mix(p, q, s / steps));
  }
  if (!closed) out.push(points[n - 1] as Point);
  return out;
}

const mix = (p: Point, q: Point, t: number): Point => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});

function clearance(p: Point, loops: Point[][]): number {
  let d = Infinity;
  for (const loop of loops) for (const q of loop) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y));
  return d;
}

function inside(p: Point, loops: Point[][]): boolean {
  let odd = false;
  for (const loop of loops) {
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length] as Point;
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
        odd = !odd;
      }
    });
  }
  return odd;
}
