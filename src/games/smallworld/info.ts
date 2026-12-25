import type { GameInfo } from 'gato-manoso-template/catalog';

export const info = {
  id: 'smallworld',
  title: 'Small World Underground',
  blurb: 'Lead odd races through the caves, and drop them when they run out of steam.',
  players: '2 to 5 players',
  saveKey: 'swu-save-v1',
  speedKey: 'swu-speed',
} as const satisfies GameInfo;
