// Colours and wording shared by the screens of the game.

import type { CardId, Demand, Industry } from '../engine/data';
import { INDUSTRY_NAMES, isIndustryCard, MERCHANT_TOWNS } from '../engine/data';
import type { MerchantTown, Town } from '../engine/data';
import { PLACE_NAMES } from '../engine/map';

export const PLAYER_COLORS = ['#e5604e', '#4fa8e6', '#77c45e', '#bb8cf0'] as const;
/** The same colours, deep enough for the painted pieces to stand on. */
export const PLAYER_FACES = ['#b23a2c', '#2272ad', '#468a35', '#7a4bb8'] as const;

export const colorOf = (player: number): string => PLAYER_COLORS[player] ?? '#999';
export const faceOf = (player: number): string => PLAYER_FACES[player] ?? '#555';

export type Region = 'derwent' | 'potteries' | 'coalfield' | 'ironcountry' | 'city';

/** Towns share a colour, on the map and on their cards, with their part of the country. */
export const REGIONS: Record<Town, Region> = {
  belper: 'derwent',
  derby: 'derwent',
  leek: 'potteries',
  stoke: 'potteries',
  stone: 'potteries',
  uttoxeter: 'potteries',
  stafford: 'coalfield',
  burton: 'coalfield',
  cannock: 'coalfield',
  tamworth: 'coalfield',
  walsall: 'coalfield',
  coalbrookdale: 'ironcountry',
  dudley: 'ironcountry',
  kidderminster: 'ironcountry',
  wolverhampton: 'ironcountry',
  worcester: 'ironcountry',
  birmingham: 'city',
  coventry: 'city',
  nuneaton: 'city',
  redditch: 'city',
};

export const REGION_COLORS: Record<Region, string> = {
  derwent: '#1f6b66',
  potteries: '#2a568f',
  coalfield: '#8a2f2a',
  ironcountry: '#86601a',
  city: '#5f3f86',
};

export function cardName(card: CardId): string {
  if (card === 'wildTown') return 'Any town';
  if (card === 'wildIndustry') return 'Any industry';
  if (card === 'makersCard') return 'Cotton or manufacturer';
  if (isIndustryCard(card)) {
    const industry = card.replace('Card', '') as Industry;
    return INDUSTRY_NAMES[industry];
  }
  return PLACE_NAMES[card];
}

export const DEMAND_NAMES: Record<Demand, string> = {
  cotton: 'cotton',
  goods: 'manufactured goods',
  pottery: 'pottery',
  all: 'cotton, manufactured goods and pottery',
  none: 'nothing',
};

export const BONUS_SHORT: Record<MerchantTown, string> = {
  shrewsbury: '4 points',
  nottingham: '3 points',
  warrington: '£5',
  oxford: '2 income',
  gloucester: 'Free develop',
};

export function bonusText(town: MerchantTown): string {
  switch (MERCHANT_TOWNS[town].bonus) {
    case 'vp3':
      return '3 points';
    case 'vp4':
      return '4 points';
    case 'money5':
      return '£5';
    case 'income2':
      return '2 steps on the income track';
    case 'develop':
      return 'one tile developed without paying iron';
  }
}

export const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
