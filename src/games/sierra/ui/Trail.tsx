// The trail: four pieces of land to choose from, each with its animals.

import type { JSX } from 'react';
import { hexOf } from '../engine/hex';
import { SHAPES } from '../engine/data';
import type { Animal, Piece } from '../engine/data';
import { cellsOf } from '../engine/actions';
import type { GameState } from '../engine/types';
import { AnimalIcon, Firefly, HEX } from './art/Hexes';
import { LandHex } from './Board';
import { ANIMAL_NAME, HABITAT_NAME } from './looks';

/** Where the hexagons of each shape are drawn on the trail. */
const PICTURES = Object.fromEntries(
  (Object.keys(SHAPES) as (keyof typeof SHAPES)[]).map((shape) => {
    const spots = cellsOf(shape, { q: 0, r: 0, turn: 0 }).map((k) => {
      const { q, r } = hexOf(k);
      return { x: 86.6 * (q + r / 2), y: 75 * r };
    });
    const [xs, ys] = [spots.map((s) => s.x), spots.map((s) => s.y)];
    const [left, top] = [Math.min(...xs) - 46, Math.min(...ys) - 53];
    return [shape, { spots, viewBox: `${left} ${top} ${Math.max(...xs) + 46 - left} ${Math.max(...ys) + 53 - top}` }];
  }),
);

export function PieceArt({ piece }: { piece: Piece }): JSX.Element {
  const picture = PICTURES[piece.shape];
  return (
    <svg className="piece" viewBox={picture?.viewBox} aria-hidden="true">
      {piece.tiles.map((tile, i) => (
        <g key={i} transform={`translate(${picture?.spots[i]?.x} ${picture?.spots[i]?.y})`}>
          <LandHex {...tile} />
          <path d={HEX} className="rim" />
        </g>
      ))}
    </svg>
  );
}

const pieceName = (piece: Piece): string =>
  piece.tiles
    .map((t) => {
      const homes = t.homes.map((a) => ANIMAL_NAME[a]).join(' or ');
      return HABITAT_NAME[t.habitat] + (homes && ` for ${homes}`) + (t.den ? ' with a den' : '');
    })
    .join(', ');

const animalNames = (animals: readonly Animal[]): string => animals.map((a) => ANIMAL_NAME[a]).join(' and ');

function Company({ animals }: { animals: readonly Animal[] }): JSX.Element {
  return (
    <span className="lot-animals">
      {animals.map((a, i) => (
        <AnimalIcon key={i} animal={a} />
      ))}
    </span>
  );
}

export function Trail({
  state,
  open,
  mixing,
  land,
  animal,
  leaving,
  onPair,
  onLand,
  onAnimal,
  onLeave,
}: {
  state: GameState;
  /** The player may choose now. */
  open: boolean;
  /** Choosing land and animals from different places. */
  mixing: boolean;
  land: number | null;
  animal: number | null;
  /** Choosing places that get new animals: those chosen so far. */
  leaving: readonly number[] | null;
  onPair: (index: number) => void;
  onLand: (index: number) => void;
  onAnimal: (index: number) => void;
  onLeave: (index: number) => void;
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
                aria-label={animalNames(lot.animals)}
                onClick={() => onAnimal(i)}
                data-testid={`animal-${i}`}
              >
                <Company animals={lot.animals} />
              </button>
            </div>
          );
        }
        if (leaving) {
          return (
            <button
              key={i}
              className={leaving.includes(i) ? 'lot active' : 'lot'}
              aria-pressed={leaving.includes(i)}
              aria-label={animalNames(lot.animals)}
              onClick={() => onLeave(i)}
              data-testid={`leave-${i}`}
            >
              <PieceArt piece={lot.piece} />
              <Company animals={lot.animals} />
            </button>
          );
        }
        return (
          <button
            key={i}
            className="lot"
            disabled={!open}
            onClick={() => onPair(i)}
            aria-label={`${pieceName(lot.piece)}. With ${animalNames(lot.animals)}${lot.fireflies ? ' and a firefly' : ''}`}
            data-testid={`lot-${i}`}
          >
            <PieceArt piece={lot.piece} />
            <Company animals={lot.animals} />
            {fireflies}
          </button>
        );
      })}
    </div>
  );
}

/** What the player has taken and is about to use; tap an animal to settle it first. */
export function Held({
  piece,
  animals,
  chosen,
  onChoose,
}: {
  piece: Piece | null;
  animals: readonly Animal[];
  chosen?: Animal | undefined;
  onChoose?: (animal: Animal) => void;
}): JSX.Element {
  return (
    <span className="held">
      {piece && <PieceArt piece={piece} />}
      <span className="held-animals">
        {animals.map((a, i) =>
          onChoose && new Set(animals).size > 1 ? (
            <button
              key={i}
              className={a === chosen ? 'active' : ''}
              aria-pressed={a === chosen}
              aria-label={ANIMAL_NAME[a]}
              onClick={() => onChoose(a)}
              data-testid={`held-${i}`}
            >
              <AnimalIcon animal={a} />
            </button>
          ) : (
            <AnimalIcon key={i} animal={a} />
          ),
        )}
      </span>
    </span>
  );
}
