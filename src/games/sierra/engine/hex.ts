// Hexagons with a corner at the top, addressed by axial coordinates. A cell is
// stored under the key "q,r".

export interface Hex {
  q: number;
  r: number;
}

/** The six directions, clockwise from the right. */
export const DIRECTIONS: readonly Hex[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

export const keyOf = (h: Hex): string => `${h.q},${h.r}`;

export function hexOf(key: string): Hex {
  const [q, r] = key.split(',').map(Number);
  return { q: q ?? 0, r: r ?? 0 };
}

export function neighbor(h: Hex, turn: number): Hex {
  const d = DIRECTIONS[turn % 6] ?? { q: 0, r: 0 };
  return { q: h.q + d.q, r: h.r + d.r };
}

/** Turn around 0,0 by this many sixths, clockwise. */
export function rotated(h: Hex, turn: number): Hex {
  let { q, r } = h;
  for (let i = 0; i < turn % 6; i++) [q, r] = [-r, q + r];
  return { q, r };
}

const around = new Map<string, readonly string[]>();

/** The keys of the six cells touching this one, clockwise from the right. */
export function neighbors(key: string): readonly string[] {
  let keys = around.get(key);
  if (!keys) {
    const h = hexOf(key);
    keys = DIRECTIONS.map((_, turn) => keyOf(neighbor(h, turn)));
    around.set(key, keys);
  }
  return keys;
}

/** Steps from one cell to another. */
export function distance(a: string, b: string): number {
  const [p, s] = [hexOf(a), hexOf(b)];
  const [dq, dr] = [p.q - s.q, p.r - s.r];
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
}
