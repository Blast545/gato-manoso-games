// Names and colors as players see them.

import type { Animal, Habitat } from '../engine/data';

export const HABITAT_NAME: Record<Habitat, string> = {
  peaks: 'Peaks',
  forest: 'Forest',
  grassland: 'Grassland',
  lagoon: 'Lagoon',
  canyon: 'Canyon',
};

export const ANIMAL_NAME: Record<Animal, string> = {
  condor: 'Condor',
  puma: 'Puma',
  toucan: 'Toucan',
  capybara: 'Capybara',
  flamingo: 'Flamingo',
};

const PLAYER_COLORS = ['#b3363f', '#2c5fb8', '#6b45a6', '#0f766a'];
export const colorOf = (player: number): string => PLAYER_COLORS[player] ?? '#4d5a4a';

export const count = (n: number, what: string): string => `${n} ${what}${n === 1 ? '' : 's'}`;
export const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
