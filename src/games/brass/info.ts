import type { GameInfo } from 'gato-manoso-template/catalog';

export const info = {
  id: 'brass',
  title: 'Brass: Birmingham',
  blurb: 'Build mills, canals and railways through the Industrial Revolution.',
  players: '2 to 4 players',
  saveKey: 'brass-save-v1',
  speedKey: 'brass-speed',
} as const satisfies GameInfo;
