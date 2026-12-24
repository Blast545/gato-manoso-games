// The cards in hand.

import type { CSSProperties, JSX } from 'react';
import { CARD_INDUSTRIES, isIndustryCard, isWild } from '../engine/data';
import type { CardId, Town } from '../engine/data';
import { SPACES } from '../engine/map';
import city from '../art/view-city.webp';
import coalfield from '../art/view-coalfield.webp';
import derwent from '../art/view-derwent.webp';
import ironcountry from '../art/view-ironcountry.webp';
import potteries from '../art/view-potteries.webp';
import { Icon } from './art/Icon';
import { Piece } from './art/Piece';
import { REGIONS, REGION_COLORS, cardName } from './looks';
import type { Region } from './looks';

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
        <span className="card-pieces large">
          {CARD_INDUSTRIES[card].map((i) => (
            <Piece key={i} id={i} />
          ))}
        </span>
        <b>{card === 'makersCard' ? 'Cotton or maker' : cardName(card)}</b>
      </>
    );
  }
  const industries = [...new Set(SPACES[card as Town].flat())];
  return (
    <>
      <span className="card-pieces">
        {industries.map((i) => (
          <Piece key={i} id={i} />
        ))}
      </span>
      <b className={cardName(card).length > 11 ? 'long' : undefined}>{cardName(card).replace('-on-Trent', '')}</b>
    </>
  );
}

const VIEWS: Record<Region, string> = { derwent, potteries, coalfield, ironcountry, city };

function styleOf(card: CardId): CSSProperties {
  if (isWild(card)) return { '--card': '#8a5a17' } as CSSProperties;
  if (isIndustryCard(card)) return { '--card': '#33303c' } as CSSProperties;
  const region = REGIONS[card as Town];
  return { '--card': REGION_COLORS[region], backgroundImage: `url(${VIEWS[region]})` } as CSSProperties;
}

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
            className={`card${chosen ? ' chosen' : ''}${isWild(card) ? ' wild' : isIndustryCard(card) ? ' trade' : ''}`}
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
