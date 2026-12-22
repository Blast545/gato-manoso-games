// Shared visual vocabulary: terrain and player colors, plus one-line
// explanations. The board and the legend both read from here so they can never
// disagree.

import type { FigureKind } from '../engine/types';
import type { MarkerId, Terrain } from '../engine/data';

export const TERRAIN_FILL: Record<Terrain, string> = {
  mine: '#e0a03a',
  mushroom: '#4f9d4c',
  crystal: '#8a55cf',
  mud: '#7d4a30',
  blackMountain: '#69728a',
  river: '#2c9ccb',
  chasm: '#130d12',
};

/** Seat colours. Pieces always add a pale rim, so they stand off any terrain. */
export const PLAYER_COLORS = ['#d9342b', '#f0b81f', '#2b62d9', '#d64f9e', '#12a594'];

/** The same colours lightened for names on the dark panels. */
export const PLAYER_TEXT = ['#ff8577', '#ffd15c', '#8fb4ff', '#ff9bd0', '#5fdccb'];

/** Regions count from 1 on screen; the engine's ids count from 0. */
export const regionLabel = (id: number): string => `#${id + 1}`;

/** What each terrain means for play, in one line. */
export const TERRAIN_HELP: Record<Terrain, string> = {
  mine: 'The Mining power scores here; Iron Dwarves forge a Silver Hammer per Mine.',
  mushroom: 'Shrooms score here; the Shield power grows armor here.',
  crystal:
    'The Mystic power scores here; Will-o’-Wisps roll their die near theirs.',
  mud: 'Mudmen grow a token per Mudpool; the Muddy power scores here.',
  blackMountain:
    'The immovable mountain gives +1 defense; the Stone power scores here.',
  river:
    'Costs only 1 to conquer, but must be emptied at turn’s end (Kraken excepted).',
  chasm: 'Impassable, never enterable; Spiderines treat their shores as adjacent.',
};

export const FIGURE_HELP: Record<FigureKind, string> = {
  balrog: 'The Balrog — its region is immune to everyone and scores for nobody.',
  greatAncient: 'The Great Ancient (Cultists) — makes its region immune.',
  queen: 'The Queen (Royal power) — makes its region immune.',
  ghost: 'The Tomb-raider’s Ghost (Crypt) — makes its region immune.',
  volcano: 'The Volcano — the Flames’ entry point onto the map.',
};

/** One-line reminders of what each Place/Relic does for its holder. */
export const MARKER_HELP: Record<MarkerId, string> = {
  altarOfSouls: 'Sacrifice one of your In-Decline tokens for +3 coins at turn’s end.',
  cryptOfTombRaider: 'Lets its holder place the protective Ghost each turn.',
  diamondFields: '+1 coin for its region and every same-terrain region of that race.',
  greatBrassPipe: 'All regions of its terrain count as adjacent for its holder.',
  fountainOfYouth: '+1 troop token at the start of its holder’s turn.',
  keepOnMotherland: '+1 coin at turn’s end and +1 defense — even In Decline.',
  mineOfLostDwarf: '+2 coins at turn’s end — even In Decline.',
  stonehedge: 'Grants its holder a hidden extra Special Power.',
  wickedestPentacle: 'Unleashed the Balrog when discovered.',
  flyingDoormat: 'Once per turn: conquer any region, however far away.',
  froggysRing: 'Collects 1 coin from every player bordering its region.',
  stinkyTrollsSocks: 'Once per turn: conquer a region as if it were empty.',
  scepterOfAvarice: 'Doubles the coins one region produces at turn’s end.',
  shinyOrb: 'Once per turn: replace a lone enemy token with one of yours.',
  swordOfKillerRabbit: 'Once per turn: one conquest costs 2 fewer tokens.',
};
