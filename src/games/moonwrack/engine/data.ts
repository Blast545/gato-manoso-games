// Every card of Moonwrack. What a card does is written as data, so the engine
// carries it out and the screen explains it from the same source.

export const ESSENCES = ['ember', 'brine', 'moss', 'gloam', 'pearl'] as const;
export type Essence = (typeof ESSENCES)[number];
/** Pearls are apart: they stand in for any other essence, and storms leave them. */
export const COMMON = ['ember', 'brine', 'moss', 'gloam'] as const;
export type Common = (typeof COMMON)[number];
export type Bundle = Partial<Record<Essence, number>>;

export type Kind = 'creature' | 'device' | 'keepsake';
export type Group = 'curio' | 'wrecker' | 'landmark' | 'figurehead' | 'lantern';
/** What discounts and points may count. */
export type Counted = Kind | 'landmark' | 'figurehead';

/** What a card brings at the start of each round. */
export interface Harvest {
  gain: Bundle;
  /** Once for every `each` of this essence you hold, up to `max` times. */
  per?: { essence: Essence; each: number; max: number };
}

/** Something a card can do as your turn. */
export interface Power {
  /** False: it does not tire the card, so it works as often as you can pay. */
  tires?: false;
  pay?: Bundle;
  /** Pay this many of one common essence of your choice. */
  payOne?: number;
  gain?: Bundle;
  /** Gain this many of one common essence of your choice. */
  gainOne?: number;
  draw?: number;
  /** Every rival still out loses this many essences. */
  storm?: number;
  /** Light lamps on this card, a point each. */
  lamps?: number;
  /** Make another tired card ready again; never one that can do this itself. */
  wake?: Kind | 'any';
}

export type Passive =
  | { type: 'less'; what: Counted; off: Bundle }
  | { type: 'ward' }
  | { type: 'onPlay'; what: Counted; gain: Bundle }
  | { type: 'onScrap'; gain: Bundle };

export interface Card {
  id: string;
  name: string;
  group: Group;
  /** Curios only. */
  kind?: Kind;
  cost: Bundle;
  /** What a curio breaks down into, if not into a pearl. */
  scrap?: Bundle;
  /** Landmarks: the round in which the tide uncovers it. */
  depth?: number;
  points?: number;
  pointsPer?: { what: Counted; points: number };
  harvest?: Harvest[];
  powers?: Power[];
  passives?: Passive[];
}

export const GOAL = 13;
/** The sea returns after this round, whatever the score. */
export const LAST_ROUND = 8;
export const PACK_SIZE = 9;
export const KEEP = 4;
/** Essences at the start; pearls have to be earned. */
export const START: Bundle = { ember: 2, brine: 2, moss: 2, gloam: 2 };
/** Landmarks per depth, by number of players. */
export const SHORE: Record<number, readonly number[]> = { 2: [2, 2, 1], 3: [2, 2, 2], 4: [3, 2, 2] };
export const FIGUREHEADS_SHOWN = 3;
/** Lanterns on the jetty beyond one each. */
export const SPARE_LANTERNS = 3;

type Body = Omit<Card, 'id' | 'group'>;
const group = (name: Group, cards: Record<string, Body>): Card[] =>
  Object.entries(cards).map(([id, body]) => ({ id, group: name, ...body }));

export const CURIOS = group('curio', {
  // ---------- creatures ----------
  cinderclaw: {
    name: 'Cinderclaw Crab', kind: 'creature', cost: { brine: 1, moss: 1 }, scrap: { ember: 2 },
    harvest: [{ gain: { ember: 1 } }],
    powers: [{ pay: { brine: 1 }, gain: { ember: 2 } }],
  },
  lanterneel: {
    name: 'Lantern Eel', kind: 'creature', cost: { brine: 2 }, scrap: { brine: 2 },
    harvest: [{ gain: { ember: 1 } }],
    powers: [{ pay: { ember: 1 }, gain: { brine: 2, gloam: 2 } }],
  },
  mossback: {
    name: 'Old Mossback', kind: 'creature', cost: { moss: 2, brine: 2 }, scrap: { moss: 2 }, points: 1,
    harvest: [{ gain: { moss: 2 } }],
  },
  inkmother: {
    name: 'The Ink Mother', kind: 'creature', cost: { brine: 2, gloam: 2 }, scrap: { gloam: 2 }, points: 1,
    harvest: [{ gain: { gloam: 2 } }],
    powers: [{ storm: 2 }],
  },
  bellgull: {
    name: 'Gull with a Bell', kind: 'creature', cost: { moss: 1, ember: 1 }, scrap: { brine: 1, moss: 1 },
    powers: [{ gain: { brine: 1, moss: 1 } }],
  },
  tidecat: {
    name: 'The Harbourmaster’s Cat', kind: 'creature', cost: { gloam: 1, ember: 1 }, scrap: { gloam: 2 }, points: 1,
    powers: [{ gainOne: 1 }],
  },
  glassjelly: {
    name: 'Glass Jellies', kind: 'creature', cost: { brine: 1, gloam: 1 }, scrap: { brine: 1, gloam: 1 },
    harvest: [{ gain: { brine: 1 } }],
    powers: [{ pay: { brine: 1 }, gain: { gloam: 2 }, storm: 2 }],
  },
  hermit: {
    name: 'Hermit in a Teapot', kind: 'creature', cost: { moss: 1, brine: 1 }, scrap: { moss: 2 },
    harvest: [{ gain: { brine: 1, moss: 1 } }],
    passives: [{ type: 'ward' }],
  },
  mudwhale: {
    name: 'Whale That Walks', kind: 'creature', cost: { brine: 3, moss: 2 }, scrap: { brine: 2 }, points: 2,
    harvest: [{ gain: { brine: 2, moss: 1 } }],
  },
  furnacenewt: {
    name: 'Furnace Newt', kind: 'creature', cost: { ember: 1, brine: 1 }, scrap: { ember: 2 },
    powers: [{ gain: { ember: 3 } }],
  },
  reedheron: {
    name: 'Patient Heron', kind: 'creature', cost: { moss: 1, gloam: 1 }, scrap: { moss: 1, gloam: 1 },
    harvest: [{ gain: { moss: 1 } }],
    powers: [{ draw: 1 }],
  },
  oysterking: {
    name: 'The Oyster King', kind: 'creature', cost: { brine: 2, moss: 2 }, scrap: { brine: 1, moss: 1 },
    points: 1,
    harvest: [{ gain: { pearl: 1 } }],
  },
  duskbat: {
    name: 'Duskbat Swarm', kind: 'creature', cost: { gloam: 2 }, scrap: { gloam: 2 },
    harvest: [{ gain: { gloam: 2 } }],
  },
  puffer: {
    name: 'Bad-Tempered Puffer', kind: 'creature', cost: { ember: 1, brine: 1 }, scrap: { ember: 1, brine: 1 },
    powers: [{ storm: 1, gain: { ember: 1, brine: 1 } }],
  },
  barnacles: {
    name: 'Barnacle Choir', kind: 'creature', cost: { moss: 1, gloam: 1 }, scrap: { brine: 1, gloam: 1 },
    harvest: [{ gain: { brine: 1 } }],
    passives: [{ type: 'onPlay', what: 'creature', gain: { gloam: 2 } }],
  },
  jester: {
    name: 'Fish That Tells Jokes', kind: 'creature', cost: { ember: 2, brine: 1 }, scrap: { ember: 1, moss: 1 },
    points: 1,
    powers: [{ gain: { ember: 1, gloam: 1 } }],
  },

  // ---------- devices ----------
  tidewheel: {
    name: 'Tide Wheel', kind: 'device', cost: { ember: 1, moss: 1 }, scrap: { ember: 1, brine: 1 },
    harvest: [{ gain: { brine: 1 } }],
    powers: [{ pay: { brine: 1 }, gain: { ember: 1, moss: 2 } }],
  },
  pearlpress: {
    name: 'Pearl Press', kind: 'device', cost: { ember: 1, brine: 1 }, scrap: { brine: 2 },
    powers: [{ payOne: 1, gain: { pearl: 1 } }],
  },
  cuckoo: {
    name: 'Drowned Cuckoo Clock', kind: 'device', cost: { ember: 1, gloam: 2 }, scrap: { ember: 1, gloam: 1 },
    points: 1,
    powers: [{ pay: { gloam: 1 }, wake: 'any' }],
  },
  bellows: {
    name: 'Bellows of the Deep', kind: 'device', cost: { moss: 1, ember: 1 }, scrap: { ember: 2 },
    powers: [{ pay: { ember: 1 }, gain: { ember: 3, moss: 1 } }],
  },
  bucketchain: {
    name: 'Bucket Chain', kind: 'device', cost: { moss: 2 }, scrap: { moss: 1, brine: 1 },
    powers: [{ tires: false, pay: { brine: 2 }, gain: { moss: 1, ember: 1 } }, { gain: { brine: 2 } }],
  },
  astrolabe: {
    name: 'Drunken Astrolabe', kind: 'device', cost: { gloam: 1, brine: 1 }, scrap: { gloam: 2 },
    harvest: [{ gain: { gloam: 1 } }],
    powers: [{ pay: { gloam: 1 }, gainOne: 2 }],
  },
  windingkey: {
    name: 'Winding Key', kind: 'device', cost: { ember: 1 }, scrap: { ember: 2 },
    powers: [{ wake: 'creature' }, { gain: { ember: 1, moss: 1 } }],
  },
  divingbell: {
    name: 'Patched Diving Bell', kind: 'device', cost: { ember: 2, brine: 1 }, scrap: { brine: 2 }, points: 1,
    powers: [{ draw: 1 }],
    passives: [{ type: 'less', what: 'landmark', off: { brine: 2 } }],
  },
  kettle: {
    name: 'Kettle of Small Hours', kind: 'device', cost: { brine: 1, moss: 1 }, scrap: { ember: 1, moss: 1 },
    powers: [{ pay: { brine: 1 }, gain: { gloam: 3, moss: 1 } }],
  },
  loom: {
    name: 'Kelp Loom', kind: 'device', cost: { moss: 2 }, scrap: { moss: 2 },
    harvest: [{ gain: { moss: 1 } }],
    powers: [{ pay: { moss: 2 }, lamps: 1 }],
  },
  dredger: {
    name: 'Clanking Dredger', kind: 'device', cost: { ember: 3, moss: 1 }, scrap: { ember: 2 }, points: 1,
    harvest: [{ gain: { ember: 2, brine: 1 } }],
  },
  magnet: {
    name: 'Wreck Magnet', kind: 'device', cost: { ember: 1, gloam: 1 }, scrap: { ember: 1, gloam: 1 },
    passives: [{ type: 'onScrap', gain: { ember: 1, gloam: 1 } }],
    powers: [{ draw: 1 }],
  },
  orrery: {
    name: 'Orrery of Lost Moons', kind: 'device', cost: { ember: 2, gloam: 2, pearl: 1 }, scrap: { gloam: 1, brine: 1 },
    points: 2,
    powers: [{ pay: { gloam: 2 }, lamps: 1 }],
  },
  windmill: {
    name: 'Upside-Down Windmill', kind: 'device', cost: { ember: 1, brine: 1 }, scrap: { moss: 1, gloam: 1 },
    powers: [{ gainOne: 1, storm: 1 }],
  },

  // ---------- keepsakes ----------
  bottledsquall: {
    name: 'Bottled Squall', kind: 'keepsake', cost: { brine: 1, gloam: 1 }, scrap: { brine: 2 },
    harvest: [{ gain: { brine: 2 } }],
    powers: [{ pay: { gloam: 1 }, storm: 3 }],
  },
  seaharp: {
    name: 'Sea-Bone Harp', kind: 'keepsake', cost: { moss: 2, brine: 1 }, scrap: { moss: 1, brine: 1 }, points: 1,
    passives: [{ type: 'onPlay', what: 'creature', gain: { moss: 1, brine: 1 } }],
    powers: [{ gain: { brine: 1, moss: 1 } }],
  },
  wetledger: {
    name: 'Ledger of Debts at Sea', kind: 'keepsake', cost: { gloam: 2, moss: 1 }, scrap: { gloam: 1, moss: 1 },
    harvest: [{ gain: { gloam: 1 }, per: { essence: 'pearl', each: 1, max: 3 } }],
    powers: [{ pay: { gloam: 3 }, gain: { pearl: 2 } }],
  },
  strandpearls: {
    name: 'String of Black Pearls', kind: 'keepsake', cost: { gloam: 2, brine: 1 }, scrap: { gloam: 2 }, points: 1,
    powers: [{ pay: { gloam: 1 }, gain: { pearl: 1 } }],
  },
  kelpmap: {
    name: 'Map Drawn on Kelp', kind: 'keepsake', cost: { moss: 1, brine: 1 }, scrap: { moss: 2 },
    harvest: [{ gain: { moss: 1 } }],
    passives: [{ type: 'less', what: 'landmark', off: { moss: 1, ember: 1 } }],
  },
  mask: {
    name: 'Mask of Someone Else', kind: 'keepsake', cost: { gloam: 1, ember: 2 }, scrap: { ember: 1, gloam: 1 },
    points: 2,
    powers: [{ payOne: 1, gainOne: 3 }],
  },
  candle: {
    name: 'Candle That Burns Wet', kind: 'keepsake', cost: { ember: 2 }, scrap: { ember: 2 },
    harvest: [{ gain: { ember: 2 } }],
  },
  siren: {
    name: 'Siren’s Hairbrush', kind: 'keepsake', cost: { brine: 2, gloam: 1 }, scrap: { brine: 1, gloam: 1 }, points: 1,
    harvest: [{ gain: { brine: 1 }, per: { essence: 'gloam', each: 2, max: 2 } }],
  },
  violin: {
    name: 'Waterlogged Violin', kind: 'keepsake', cost: { gloam: 2 }, scrap: { moss: 1, gloam: 1 },
    powers: [{ gain: { gloam: 2, moss: 1 } }, { wake: 'keepsake' }],
  },
  crown: {
    name: 'Drowned Queen’s Crown', kind: 'keepsake', cost: { pearl: 2, gloam: 1 }, scrap: { gloam: 1, ember: 1 }, points: 3,
  },
  snowglobe: {
    name: 'Globe with a Storm in It', kind: 'keepsake', cost: { brine: 2, gloam: 2 }, scrap: { brine: 2 }, points: 1,
    harvest: [{ gain: { brine: 1, gloam: 1 } }],
    passives: [{ type: 'ward' }],
  },
  seedjar: {
    name: 'Jar of Sleeping Seeds', kind: 'keepsake', cost: { moss: 1, ember: 1 }, scrap: { moss: 2 },
    harvest: [{ gain: { moss: 1 } }],
    powers: [{ pay: { ember: 1 }, gain: { moss: 2 } }],
  },
  parasol: {
    name: 'Umbrella for Rain from Below', kind: 'keepsake', cost: { brine: 1, ember: 1 }, scrap: { brine: 1, ember: 1 },
    harvest: [{ gain: { brine: 1 } }],
    powers: [{ pay: { brine: 2 }, gain: { pearl: 1, moss: 1 } }],
    passives: [{ type: 'ward' }],
  },
  spyglass: {
    name: 'Tomorrow’s Spyglass', kind: 'keepsake', cost: { gloam: 1, ember: 1 }, scrap: { gloam: 2 },
    powers: [{ draw: 1 }, { gain: { ember: 1, gloam: 1 } }],
  },
});

export const WRECKERS = group('wrecker', {
  nell: {
    name: 'Nell Tallow, Lamplighter', cost: {},
    harvest: [{ gain: { ember: 1, moss: 1 } }],
    powers: [{ payOne: 3, lamps: 1 }],
  },
  osric: {
    name: 'Osric Fenn, Eel Whisperer', cost: {},
    harvest: [{ gain: { brine: 1, moss: 1 } }],
    passives: [{ type: 'less', what: 'creature', off: { brine: 1, moss: 1 } }],
  },
  dot: {
    name: 'Dot Sprocket, Tinkerer', cost: {},
    harvest: [{ gain: { ember: 1, gloam: 1 } }],
    passives: [{ type: 'less', what: 'device', off: { ember: 1, moss: 1 } }],
  },
  yarrow: {
    name: 'Mother Yarrow, Kelp Gardener', cost: {},
    harvest: [{ gain: { moss: 1, brine: 1 } }],
    powers: [{ pay: { moss: 1 }, gainOne: 2 }],
  },
  vesper: {
    name: 'Vesper Quill, Night Clerk', cost: {},
    harvest: [{ gain: { gloam: 1 } }],
    powers: [{ draw: 1 }],
  },
  tobias: {
    name: 'Tobias Marrow, Pearl Diver', cost: {},
    powers: [{ pay: { brine: 1 }, gain: { pearl: 1 } }],
    harvest: [{ gain: { brine: 2 } }],
  },
  ines: {
    name: 'Inés Bravo, Stormcaller', cost: {},
    harvest: [{ gain: { brine: 1, gloam: 1 } }],
    powers: [{ storm: 1, gain: { gloam: 1 } }],
    passives: [{ type: 'ward' }],
  },
  bram: {
    name: 'Bram Hollow, Ragpicker', cost: {},
    harvest: [{ gain: { gloam: 1 } }],
    passives: [{ type: 'onScrap', gain: { moss: 1, ember: 1 } }],
  },
  pia: {
    name: 'Pia Wren, Clock Mender', cost: {},
    harvest: [{ gain: { moss: 1, ember: 1 } }],
    powers: [{ wake: 'any' }],
  },
  cormac: {
    name: 'Cormac Dray, Harbour Guide', cost: {},
    harvest: [{ gain: { ember: 1, brine: 1 } }],
    passives: [{ type: 'less', what: 'landmark', off: { ember: 1, brine: 1, moss: 1 } }],
  },
});

export const LANDMARKS = group('landmark', {
  // ---------- by the shore ----------
  fishmarket: {
    name: 'The Silent Fish Market', depth: 1, cost: { brine: 5, ember: 3 }, points: 1,
    powers: [{ pay: { brine: 2 }, lamps: 1 }],
  },
  greenhouse: {
    name: 'The Flooded Greenhouse', depth: 1, cost: { moss: 5, brine: 3 }, points: 1,
    powers: [{ pay: { moss: 2 }, lamps: 1 }],
  },
  bakery: {
    name: 'The Bakery Still Warm', depth: 1, cost: { ember: 5, moss: 3 }, points: 1,
    powers: [{ pay: { ember: 2 }, lamps: 1 }],
  },
  theatre: {
    name: 'The Theatre of Shadows', depth: 1, cost: { gloam: 5, ember: 3 }, points: 1,
    powers: [{ pay: { gloam: 2 }, lamps: 1 }],
  },
  // ---------- further out ----------
  menagerie: {
    name: 'The Salt Menagerie', depth: 2, cost: { moss: 4, brine: 4 }, points: 1,
    pointsPer: { what: 'creature', points: 1 },
  },
  workshops: {
    name: 'The Street of Workshops', depth: 2, cost: { ember: 5, brine: 3 }, points: 1,
    pointsPer: { what: 'device', points: 1 },
  },
  pawnshop: {
    name: 'The Pawnshop of Memories', depth: 2, cost: { gloam: 5, moss: 3 }, points: 1,
    pointsPer: { what: 'keepsake', points: 1 },
  },
  mint: {
    name: 'The Oyster Mint', depth: 2, cost: { brine: 4, gloam: 3 }, points: 1,
    harvest: [{ gain: { pearl: 1 } }],
    powers: [{ pay: { pearl: 1 }, lamps: 1 }],
  },
  // ---------- the deep ----------
  observatory: {
    name: 'The Observatory Below', depth: 3, cost: { gloam: 7, ember: 4 }, points: 3,
    powers: [{ pay: { gloam: 2, ember: 1 }, lamps: 2 }],
  },
  belltower: {
    name: 'The Tower That Rings Itself', depth: 3, cost: { ember: 5, brine: 4, moss: 4 }, points: 5,
    powers: [{ gain: { ember: 1, brine: 1, moss: 1 } }],
  },
  palace: {
    name: 'The Tide Palace', depth: 3, cost: { ember: 4, brine: 4, moss: 4, gloam: 4, pearl: 1 }, points: 5,
  },
  gardens: {
    name: 'The Drowned King’s Garden', depth: 3, cost: { moss: 7, gloam: 5 }, points: 3,
    powers: [{ pay: { moss: 2, brine: 1 }, lamps: 2 }],
  },
});

export const FIGUREHEADS = group('figurehead', {
  hound: { name: 'The Iron Hound', cost: { pearl: 3 }, points: 1, harvest: [{ gain: { ember: 2 } }], },
  owl: { name: 'The Owl of Black Oak', cost: { pearl: 4 }, points: 2, powers: [{ draw: 1, gain: { gloam: 1 } }] },
  lioness: { name: 'The Gilded Lioness', cost: { pearl: 5 }, points: 3 },
  twins: { name: 'The Quarrelling Twins', cost: { pearl: 5 }, points: 3 },
  saint: { name: 'The Saint of Leaks', cost: { pearl: 3 }, points: 1, passives: [{ type: 'ward' }], powers: [{ gainOne: 2 }], },
  admiral: {
    name: 'The Headless Admiral', cost: { pearl: 3 }, points: 1,
    passives: [{ type: 'less', what: 'figurehead', off: { pearl: 1 } }],
  },
  serpent: { name: 'The Smiling Serpent', cost: { pearl: 4 }, points: 2, powers: [{ storm: 2 }] },
  bride: { name: 'The Lantern Bride', cost: { pearl: 4 }, points: 2, powers: [{ payOne: 3, lamps: 1 }] },
});

export const LANTERNS = group('lantern', {
  pilot: { name: 'Pilot’s Lantern', cost: {}, powers: [{ gainOne: 2 }] },
  smuggler: { name: 'Smuggler’s Lantern', cost: {}, powers: [{ payOne: 2, gain: { pearl: 1 } }, { gainOne: 1 }] },
  reader: { name: 'Reading Lantern', cost: {}, powers: [{ payOne: 1, draw: 2 }, { draw: 1 }] },
  sleepless: { name: 'Sleepless Lantern', cost: {}, powers: [{ wake: 'any' }] },
  storm: { name: 'Storm Lantern', cost: {}, passives: [{ type: 'ward' }], powers: [{ storm: 1, gain: { brine: 1 } }] },
  rag: { name: 'Ragpicker’s Lantern', cost: {}, passives: [{ type: 'onScrap', gain: { ember: 1, moss: 1 } }] },
  guide: {
    name: 'Guide’s Lantern', cost: {},
    passives: [{ type: 'less', what: 'landmark', off: { brine: 1, gloam: 1 } }],
    powers: [{ gain: { gloam: 1 } }],
  },
  cook: { name: 'Cook’s Lantern', cost: {}, powers: [{ payOne: 1, gain: { ember: 1, brine: 1, moss: 1 } }] },
  keeper: { name: 'Keeper’s Lantern', cost: {}, points: 1 },
});

const ALL = new Map(
  [...CURIOS, ...WRECKERS, ...LANDMARKS, ...FIGUREHEADS, ...LANTERNS].map((c) => [c.id, c]),
);

export function cardOf(id: string): Card {
  const card = ALL.get(id);
  if (!card) throw new Error(`no such card: ${id}`);
  return card;
}

export const ALL_CARDS: readonly Card[] = [...ALL.values()];
