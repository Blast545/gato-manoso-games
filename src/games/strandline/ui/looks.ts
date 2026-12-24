// Names and colors as players see them.

import type { Creature, Zone } from '../engine/data';

export const ZONE_NAME: Record<Zone, string> = { spray: 'Spray', shallows: 'Shallows', deep: 'Deep' };

export const CREATURE_NAME: Record<Creature, string> = {
  crab: 'Crab',
  anemone: 'Anemone',
  shrimp: 'Shrimp',
  octopus: 'Octopus',
  starfish: 'Starfish',
};

const PLAYER_COLORS = ['#b23a26', '#1f5f9e', '#7a3f9e', '#176f5a'];
export const colorOf = (player: number): string => PLAYER_COLORS[player] ?? '#4d5a63';

export const count = (n: number, what: string): string => `${n} ${what}${n === 1 ? '' : 's'}`;
export const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
