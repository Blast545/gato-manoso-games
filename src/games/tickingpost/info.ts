import type { GameInfo } from 'gato-manoso-template/catalog';

export const info = {
  id: 'tickingpost',
  title: 'The Ticking Post',
  blurb: 'Work the night shift together, and quiet each ticking parcel before midnight.',
  players: '2 to 5 players',
  saveKey: 'tickingpost-save-v1',
  speedKey: 'tickingpost-speed',
} as const satisfies GameInfo;
