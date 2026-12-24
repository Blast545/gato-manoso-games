// The trail: four pairs of land and an animal to choose from.

import type { JSX } from 'react';
import type { Animal, Piece } from '../engine/data';
import type { GameState } from '../engine/types';
import { AnimalIcon, Firefly, HEX } from './art/Hexes';
import { LandHex } from './Board';
import { ANIMAL_NAME, HABITAT_NAME } from './looks';

export function PieceArt({ piece }: { piece: Piece }): JSX.Element {
  return (
    <svg className="piece" viewBox="-46 -53 179 106" aria-hidden="true">
      {piece.map((half, i) => (
        <g key={i} transform={`translate(${i * 86.6} 0)`}>
          <LandHex {...half} />
          <path d={HEX} className="rim" />
        </g>
      ))}
    </svg>
  );
}

const pieceName = (piece: Piece): string =>
  piece
    .map((h) => HABITAT_NAME[h.habitat] + (h.den ? ` with a den for a ${ANIMAL_NAME[h.den]}` : ''))
    .join(' and ');

export function Trail({
  state,
  open,
  mixing,
  land,
  animal,
  onPair,
  onLand,
  onAnimal,
}: {
  state: GameState;
  /** The player may choose now. */
  open: boolean;
  /** Choosing land and an animal from different pairs. */
  mixing: boolean;
  land: number | null;
  animal: number | null;
  onPair: (index: number) => void;
  onLand: (index: number) => void;
  onAnimal: (index: number) => void;
}): JSX.Element {
  return (
    <div className={mixing ? 'trail mixing' : 'trail'} data-testid="trail">
      {state.lots.map((lot, i) => {
        const fireflies = lot.fireflies > 0 && (
          <span className="lot-firefly" title="Comes with a firefly">
            <Firefly />
          </span>
        );
        if (mixing) {
          return (
            <div key={i} className="lot">
              <button
                className={land === i ? 'part active' : 'part'}
                aria-pressed={land === i}
                aria-label={pieceName(lot.piece)}
                onClick={() => onLand(i)}
                data-testid={`land-${i}`}
              >
                <PieceArt piece={lot.piece} />
                {fireflies}
              </button>
              <button
                className={animal === i ? 'part active' : 'part'}
                aria-pressed={animal === i}
                aria-label={ANIMAL_NAME[lot.animal]}
                onClick={() => onAnimal(i)}
                data-testid={`animal-${i}`}
              >
                <AnimalIcon animal={lot.animal} />
              </button>
            </div>
          );
        }
        return (
          <button
            key={i}
            className="lot"
            disabled={!open}
            onClick={() => onPair(i)}
            aria-label={`${pieceName(lot.piece)}, and a ${ANIMAL_NAME[lot.animal]}${lot.fireflies ? ', and a firefly' : ''}`}
            data-testid={`lot-${i}`}
          >
            <PieceArt piece={lot.piece} />
            <span className="lot-animal">
              <AnimalIcon animal={lot.animal} />
              <span>{ANIMAL_NAME[lot.animal]}</span>
            </span>
            {fireflies}
          </button>
        );
      })}
    </div>
  );
}

/** What the player has taken and is about to use. */
export const Held = ({ piece, animal }: { piece: Piece | null; animal: Animal | null }): JSX.Element => (
  <span className="held">
    {piece && <PieceArt piece={piece} />}
    {animal && <AnimalIcon animal={animal} />}
  </span>
);
