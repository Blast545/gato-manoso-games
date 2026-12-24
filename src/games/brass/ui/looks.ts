// Colours and wording shared by the screens of the game.

import type { CardId, Demand, Industry } from '../engine/data';
import { INDUSTRY_NAMES, isIndustryCard, MERCHANT_TOWNS } from '../engine/data';
import type { MerchantTown } from '../engine/data';
import { PLACE_NAMES } from '../engine/map';
import type { IconId } from './art/Icon';

export const PLAYER_COLORS = ['#e5604e', '#4fa8e6', '#77c45e', '#bb8cf0'] as const;
/** The same colours, dark enough for drawings on a pale tile. */
export const PLAYER_INKS = ['#a32a1c', '#155c92', '#2f6d1c', '#6a35a8'] as const;

export const colorOf = (player: number): string => PLAYER_COLORS[player] ?? '#999';
export const inkOf = (player: number): string => PLAYER_INKS[player] ?? '#333';

export const INDUSTRY_ICONS: Record<Industry, IconId> = {
  cotton: 'cotton',
  goods: 'goods',
  pottery: 'pottery',
  coal: 'coal',
  iron: 'iron',
  brewery: 'brewery',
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
