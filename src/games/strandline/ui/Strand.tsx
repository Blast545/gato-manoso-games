// The strandline: four tiles, and five creatures in the gaps under them. A tile
// and a creature that touch are free to take; every tile between two costs a pearl.

import type { JSX } from 'react';
import { DOWN, HOMES, LEFT, RIGHT, UP } from '../engine/data';
import type { Tile } from '../engine/data';
import type { GameState } from '../engine/types';
import { CreatureIcon, Pearl, Rock } from './art/Rocks';
import { CREATURE_NAME, ZONE_NAME } from './looks';

export function TileArt({ tile }: { tile: Tile }): JSX.Element {
  return (
    <svg className="tile-art" viewBox="-52 -52 104 104" aria-hidden="true">
      <Rock {...tile} />
      <rect x="-50" y="-50" width="100" height="100" rx="8" className="rim" />
    </svg>
  );
}

const SIDE_NAMES = [
  [UP, 'up'],
  [RIGHT, 'right'],
  [DOWN, 'down'],
  [LEFT, 'left'],
] as const;

const tileName = ({ mouths, oyster }: Tile): string =>
  `Tile open ${SIDE_NAMES.flatMap(([side, name]) => (mouths & side ? [name] : [])).join(', ')}${oyster ? ', with an oyster' : ''}`;

export interface Pick {
  tile: number | null;
  creature: number | null;
}

export function Strand({
  state,
  open,
  pick,
  priceOf,
  onPick,
}: {
  state: GameState;
  /** The player may choose now. */
  open: boolean;
  pick: Pick;
  /** What the pair with the one picked would cost, or null when it is out of reach. */
  priceOf: (tile: number, creature: number) => number | null;
  onPick: (part: Partial<Pick>) => void;
}): JSX.Element {
  const button = (kind: keyof Pick, i: number, label: string, art: JSX.Element): JSX.Element => {
    const other = kind === 'tile' ? pick.creature : pick.tile;
    const chosen = pick[kind] === i;
    const price = !open || other === null ? 0 : kind === 'tile' ? priceOf(i, other) : priceOf(other, i);
    const paired = open && other !== null && price !== null;
    return (
      <button
        key={`${kind}${i}`}
        className={`${kind}${chosen ? ' chosen' : ''}${paired && price === 0 ? ' free' : ''}`}
        style={{ gridColumn: `${i * 2 + (kind === 'tile' ? 2 : 1)} / span 2` }}
        disabled={!open || price === null}
        aria-pressed={chosen}
        aria-label={paired ? `${label}, ${price === 0 ? 'free' : `for ${price} ${price === 1 ? 'pearl' : 'pearls'}`}` : label}
        onClick={() => onPick({ [kind]: chosen ? null : i })}
        data-testid={`${kind}-${i}`}
      >
        {art}
        {paired && (
          <span className="price">
            {price === 0 ? 'Free' : (
              <>
                {price}
                <Pearl n={price ?? 0} />
              </>
            )}
          </span>
        )}
      </button>
    );
  };
  return (
    <div className="strand" data-testid="strand">
      {state.tiles.map((tile, i) => button('tile', i, tileName(tile), <TileArt tile={tile} />))}
      {state.creatures.map((c, i) =>
        button(
          'creature',
          i,
          `${CREATURE_NAME[c]}, lives in ${HOMES[c].map((z) => ZONE_NAME[z].toLowerCase()).join(', ')}`,
          <CreatureIcon creature={c} />,
        ),
      )}
    </div>
  );
}
