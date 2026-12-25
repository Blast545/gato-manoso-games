import type { GameInfo } from 'gato-manoso-template/catalog';

export const info = {
  id: 'moonwrack',
  title: 'Moonwrack',
  blurb: 'Race through a drowned city by lantern light, with a satchel of eight magical curios.',
  players: '2 to 4 players',
  saveKey: 'moonwrack-save-v1',
  speedKey: 'moonwrack-speed',
} as const satisfies GameInfo;
