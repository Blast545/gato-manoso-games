// Why an action is not on offer, in words for the player.

import { SELLABLE } from './data';
import { developable, linkOptions, saleOptions } from './actions';
import { ironCost, must } from './queries';
import type { Action, GameState } from './types';

export type MainAction = Extract<
  Action['type'],
  'build' | 'network' | 'develop' | 'sell' | 'loan' | 'scout' | 'pass'
>;

/** Call it only for an action that `getLegalActions` does not offer. */
export function whyNot(s: GameState, type: MainAction): string {
  const me = must(s.players[s.chooser], 'player');
  switch (type) {
    case 'build':
      return 'No card in your hand fits a space you can pay for and supply right now.';
    case 'network': {
      if (me.links === 0) return 'All your links are on the map.';
      const rich = { ...me, money: 999 };
      const players = s.players.map((p, i) => (i === s.chooser ? rich : p));
      if (linkOptions({ ...s, players }, s.chooser).length > 0) {
        return 'You cannot pay for a link right now.';
      }
      return s.era === 'rail'
        ? 'Every free railway next to your network is out of reach of coal.'
        : 'There is no free canal next to your network.';
    }
    case 'develop':
      return developable(s, s.chooser).length === 0
        ? 'You have no tiles left that can be developed.'
        : `Developing needs iron, which costs £${ironCost(s, 1)} right now.`;
    case 'sell': {
      const waiting = Object.values(s.tiles).some(
        (t) => t.owner === s.chooser && !t.flipped && SELLABLE.includes(t.industry),
      );
      if (!waiting) return 'You have no cotton mill, manufacturer or pottery waiting to sell.';
      const beer = s.merchants.map((m) => ({ ...m, beer: true }));
      return saleOptions({ ...s, merchants: beer }, s.chooser).length > 0
        ? 'You are connected to a buyer but have no beer for the sale.'
        : 'Your goods need links to a merchant who buys them, and beer.';
    }
    case 'loan':
      return 'Your income is too low for another loan.';
    case 'scout':
      return me.hand.length < 3
        ? 'Scouting costs three cards.'
        : 'You cannot scout while you hold a wild card.';
    case 'pass':
      return '';
  }
}
