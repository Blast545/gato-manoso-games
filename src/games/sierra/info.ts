import type { GameInfo } from 'gato-manoso-template/catalog';

export const info = {
  id: 'sierra',
  title: 'Sierra Mansa',
  blurb: 'Grow a quiet valley hex by hex, and give its animals a home they like.',
  players: '1 to 4 players',
  saveKey: 'sierra-save-v1',
  speedKey: 'sierra-speed',
} as const satisfies GameInfo;
