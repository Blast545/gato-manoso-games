// The cards in hand.

import type { CSSProperties, JSX } from 'react';
import { CARD_INDUSTRIES, isIndustryCard, isWild } from '../engine/data';
import type { CardId, Town } from '../engine/data';
import { SPACES } from '../engine/map';
import { Icon } from './art/Icon';
import { INDUSTRY_ICONS, cardName } from './looks';

/** Towns share a colour with their part of the map. */
const REGIONS: Record<Town, string> = {
  belper: '#2d6a66',
  derby: '#2d6a66',
  leek: '#37608f',
  stoke: '#37608f',
  stone: '#37608f',
  uttoxeter: '#37608f',
  stafford: '#93503a',
  burton: '#93503a',
  cannock: '#93503a',
  tamworth: '#93503a',
  walsall: '#93503a',
  coalbrookdale: '#7d6420',
  dudley: '#7d6420',
  kidderminster: '#7d6420',
  wolverhampton: '#7d6420',
  worcester: '#7d6420',
  birmingham: '#6b4787',
  coventry: '#6b4787',
  nuneaton: '#6b4787',
  redditch: '#6b4787',
};

function CardFace({ card }: { card: CardId }): JSX.Element {
  if (isWild(card)) {
    return (
      <>
        <Icon id="wild" className="card-art" />
        <b>{cardName(card)}</b>
      </>
    );
  }
  if (isIndustryCard(card)) {
    return (
      <>
        <span className="card-icons">
          {CARD_INDUSTRIES[card].map((i) => (
            <Icon key={i} id={INDUSTRY_ICONS[i]} className="card-art" />
          ))}
        </span>
        <b>{card === 'makersCard' ? 'Cotton or maker' : cardName(card)}</b>
      </>
    );
  }
  const industries = [...new Set(SPACES[card as Town].flat())];
  return (
    <>
      <b className={cardName(card).length > 9 ? 'long' : undefined}>
        {cardName(card).replace('-on-Trent', '')}
      </b>
      <span className="card-icons small">
        {industries.map((i) => (
          <Icon key={i} id={INDUSTRY_ICONS[i]} />
        ))}
      </span>
    </>
  );
}

const styleOf = (card: CardId): CSSProperties =>
  ({ '--card': isWild(card) ? '#b07a26' : isIndustryCard(card) ? '#4b4038' : REGIONS[card as Town] }) as CSSProperties;

export function Hand({
  cards,
  usable,
  picked,
  onPick,
}: {
  cards: readonly CardId[];
  /** Cards that can be chosen now; null when every card can. */
  usable: ReadonlySet<CardId> | null;
  /** Positions in the hand. */
  picked: readonly number[];
  onPick: (index: number) => void;
}): JSX.Element {
  return (
    <div className="hand" role="group" aria-label="Your cards" data-testid="hand">
      {cards.map((card, i) => {
        const chosen = picked.includes(i);
        return (
          <button
            key={i}
            className={`card${chosen ? ' chosen' : ''}${isWild(card) ? ' wild' : ''}`}
            style={styleOf(card)}
            disabled={usable !== null && !usable.has(card)}
            aria-pressed={chosen}
            data-testid={`card-${i}`}
            onClick={() => onPick(i)}
          >
            <CardFace card={card} />
          </button>
        );
      })}
    </div>
  );
}
