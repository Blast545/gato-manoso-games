// A card on the table, in hand or for sale. Every card is a button: tapping it
// shows what it does and what can be done with it.

import type { JSX } from 'react';
import { cardOf } from '../engine/data';
import type { Bundle } from '../engine/data';
import { CardArt } from './art/CardArt';
import { Effects, Pips } from './Effects';

export interface TileProps {
  id: string;
  /** Shown on cards that can be bought. */
  cost?: Bundle | undefined;
  points?: number;
  lamps?: number;
  /** Essences waiting on it for the next hour. */
  stowed?: Bundle | undefined;
  /** Something can be done with it now. */
  ready?: boolean;
  tired?: boolean;
  picked?: boolean;
  /** Said over the picture. */
  note?: string | undefined;
  /** Without it the card is only shown. */
  onOpen?: ((id: string) => void) | undefined;
}

const KIND: Record<string, string> = {
  wrecker: 'Wrecker', landmark: 'Landmark', figurehead: 'Figurehead', lantern: 'Lantern',
};
export const kindOf = (id: string): string => {
  const { kind, group } = cardOf(id);
  return kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : (KIND[group] ?? '');
};

export function CardTile({ id, cost, points = 0, lamps, stowed, ready, tired, picked, note, onOpen }: TileProps): JSX.Element {
  const card = cardOf(id);
  const classes = ['tile', card.group, ready && 'ready', tired && 'tired', picked && 'picked', note && 'noted'];
  return (
    <button
      className={classes.filter(Boolean).join(' ')}
      onClick={() => onOpen?.(id)}
      disabled={!onOpen}
      aria-pressed={picked}
      data-testid={`tile-${id}`}
    >
      <span className="tile-art">
        <CardArt id={id} lamps={lamps ?? 0} />
        {points > 0 && (
          <span className="tile-points" role="img" aria-label={`${points} ${points === 1 ? 'point' : 'points'}`}>
            {points}
          </span>
        )}
        {stowed && <span className="tile-stowed"><Pips of={stowed} /></span>}
        {note && <span className="tile-note">{note}</span>}
        {tired && <span className="tile-note">Tired</span>}
      </span>
      <span className="tile-name">{card.name}</span>
      <span className="tile-line">
        {(card.group === 'curio' || card.group === 'wrecker') && <span className="tile-kind">{kindOf(id)}</span>}
        {cost && <Pips of={cost} />}
      </span>
      <Effects card={card} />
    </button>
  );
}
