// The crew, their tools, and the parcels. Everything here is our own invention.

export const TOOL_IDS = ['scale', 'fork', 'stamp', 'twine', 'oil', 'coffee'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export interface Tool {
  name: string;
  /** What it does, in one sentence. */
  help: string;
}

export const COFFEE_TICKS = 2;

export const TOOLS: Record<ToolId, Tool> = {
  scale: {
    name: 'Letter scale',
    help: 'Weigh any two running cogs. Everyone sees which has the higher number, or that they are equal.',
  },
  fork: {
    name: 'Tuning fork',
    help: 'Pick a teammate’s box and a number. They say how many cogs in it have that number, stopped ones included.',
  },
  stamp: {
    name: 'Ink stamp',
    help: 'Stamp one of your cogs, so that everyone can read its number.',
  },
  twine: {
    name: 'Ball of twine',
    help: 'Tie every neighbouring pair in one of your boxes at once.',
  },
  oil: {
    name: 'Oil can',
    help: 'If your call this turn is wrong, it costs no time.',
  },
  coffee: {
    name: 'Hot coffee',
    help: `Work faster: the clock goes back ${COFFEE_TICKS} minutes.`,
  },
};

/** The night crew. Each brings the tool of their trade. */
export const CREW: Record<ToolId, { name: string; job: string }> = {
  scale: { name: 'Tomasa', job: 'weighs the letters' },
  fork: { name: 'Anselm', job: 'winds the clocks' },
  stamp: { name: 'Petra', job: 'runs the counter' },
  twine: { name: 'Rufo', job: 'wraps the parcels' },
  oil: { name: 'Nadia', job: 'drives the van' },
  coffee: { name: 'Casimir', job: 'guards the door' },
};

/** Minutes lost. */
export const COST = { tie: 1, miss: 2, touchy: 4 } as const;

export type Motif =
  | 'teapot' | 'lighthouse' | 'accordion' | 'cactus' | 'umbrella'
  | 'fish' | 'chess' | 'balloon' | 'violin' | 'snow'
  | 'mask' | 'train' | 'telescope' | 'crown' | 'cuckoo';

export interface Parcel {
  id: string;
  title: string;
  from: string;
  story: string;
  motif: Motif;
  /** Numbers run from 1 to this. */
  top: number;
  /** Minutes on the clock for 2, 3, 4 and 5 players, from test/tune.ts;
   *  the first five parcels get one more. */
  minutes: readonly [number, number, number, number];
  /** Numbers, drawn anew each time, that cost more when hit by mistake. */
  touchy?: number;
  /** For each sealed number, how many must be finished before it opens. */
  seals?: readonly number[];
  /** Tools on the shelf from the start, and those that arrive later. */
  shelf: number;
  coming: number;
  /** Cogs stamped before the start. */
  inked?: number;
  /** No strings: nobody may tie. */
  noTies?: boolean;
  /** A wrong call only says "no", not higher or lower. */
  noHints?: boolean;
  /** The clock loses two minutes each round instead of one. */
  fast?: boolean;
  /** Some boxes may be packed from high to low. */
  flips?: boolean;
}

export const PARCELS: readonly Parcel[] = [
  {
    id: 'teapot', title: 'Something for Aunt Clotilde', from: 'Larkhaven', motif: 'teapot',
    story: 'The label says teapot. Teapots don’t tick. A small one, to learn how the mechanism works.',
    top: 6, minutes: [8, 7, 7, 6], shelf: 1, coming: 0, inked: 3,
  },
  {
    id: 'lighthouse', title: 'The lamp that blinked twice', from: 'Cape Sorrow', motif: 'lighthouse',
    story: 'The keeper sent his lamp for repair. Someone repaired it a little too well.',
    top: 8, minutes: [10, 9, 8, 9], shelf: 1, coming: 1, inked: 2,
  },
  {
    id: 'accordion', title: 'An accordion, out of breath', from: 'Villa Musgo', motif: 'accordion',
    story: 'It wheezes, it ticks, and it plays one note over and over. One of its numbers is touchy.',
    top: 8, minutes: [12, 9, 8, 9], touchy: 1, shelf: 1, coming: 2,
  },
  {
    id: 'cactus', title: 'Do not water', from: 'Dry Junction', motif: 'cactus',
    story: 'A cactus with a dial. The full set of ten numbers, and no surprises besides the thorns.',
    top: 10, minutes: [14, 10, 9, 10], shelf: 1, coming: 2,
  },
  {
    id: 'umbrella', title: 'Umbrella, slightly armed', from: 'Drizzleford', motif: 'umbrella',
    story: 'One number is under wax. It stays shut until four others are finished.',
    top: 9, minutes: [12, 9, 8, 8], seals: [4], shelf: 1, coming: 2,
  },
  {
    id: 'fish', title: 'Fresh fish, two weeks late', from: 'Port Bacalao', motif: 'fish',
    story: 'Nobody wants to be near this one for long. The clock runs twice as fast.',
    top: 8, minutes: [17, 13, 9, 9], fast: true, shelf: 1, coming: 2,
  },
  {
    id: 'chess', title: 'Move thirty-one', from: 'The Gambit Club', motif: 'chess',
    story: 'A chess game by mail, and a sore loser. Two numbers are touchy.',
    top: 10, minutes: [13, 8, 10, 9], touchy: 2, shelf: 1, coming: 1,
  },
  {
    id: 'balloon', title: 'Contents: mostly air', from: 'Upper Windle', motif: 'balloon',
    story: 'It floats against the ceiling, out of reach of any string. Nobody can tie anything.',
    top: 9, minutes: [10, 8, 7, 9], noTies: true, shelf: 1, coming: 2,
  },
  {
    id: 'violin', title: 'For the second violin', from: 'Conservatory lane', motif: 'violin',
    story: 'From the first violin, with love. Three seals, to be opened one after the other.',
    top: 10, minutes: [11, 9, 8, 9], seals: [2, 4, 6], shelf: 1, coming: 2,
  },
  {
    id: 'snow', title: 'A box of real snow', from: 'Mount Tremble', motif: 'snow',
    story: 'It muffles everything. A wrong call only gets you a “no”, never higher or lower.',
    top: 9, minutes: [9, 6, 7, 6], noHints: true, shelf: 1, coming: 2,
  },
  {
    id: 'mask', title: 'Mask of a smiling stranger', from: 'Carnival quarter', motif: 'mask',
    story: 'It looks different every time you check. Some boxes are packed from high to low, and only their owner knows.',
    top: 8, minutes: [8, 8, 7, 6], flips: true, shelf: 1, coming: 2,
  },
  {
    id: 'train', title: 'The 11:52, in pieces', from: 'Platform nine', motif: 'train',
    story: 'A model train, ahead of its timetable. The clock runs twice as fast, and a number is touchy.',
    top: 10, minutes: [19, 13, 11, 11], fast: true, touchy: 1, shelf: 1, coming: 2,
  },
  {
    id: 'telescope', title: 'Do not look inside', from: 'The Observatory', motif: 'telescope',
    story: 'Somebody looked inside. Two seals, two touchy numbers, and a long night ahead.',
    top: 10, minutes: [10, 7, 8, 8], seals: [3, 6], touchy: 2, shelf: 1, coming: 2,
  },
  {
    id: 'crown', title: 'Property of the Crown', from: 'The palace, back door', motif: 'crown',
    story: 'No strings, no hints, and the King would like it back by breakfast.',
    top: 9, minutes: [8, 6, 7, 7], noTies: true, noHints: true, shelf: 2, coming: 2,
  },
  {
    id: 'cuckoo', title: 'With regards, the Cuckoo', from: 'No return address', motif: 'cuckoo',
    story: 'So this is who sent them all. One number must be the very last, two are touchy, and boxes may be back to front.',
    top: 9, minutes: [8, 6, 6, 6], seals: [8], touchy: 2, flips: true, shelf: 2, coming: 2,
  },
];

export const parcelOf = (id: string | null): Parcel | undefined => PARCELS.find((p) => p.id === id);

/** Two cogs of the lowest and highest number, six in the middle, four of the rest. */
export function copiesOf(top: number): number[] {
  const middle = (n: number): boolean => Math.abs(2 * n - (top + 1)) <= 1;
  return Array.from({ length: top + 1 }, (_, n) =>
    n === 0 ? 0 : n === 1 || n === top ? 2 : middle(n) ? 6 : 4,
  );
}
