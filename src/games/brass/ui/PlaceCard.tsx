// What stands in a town, what fits there, and what a link to it earns.

import type { JSX } from 'react';
import { Dialog } from 'gato-manoso-template/ui/Dialog';
import { INDUSTRY_NAMES, tileSpec } from '../engine/data';
import { PLACE_NAMES, SPACES_AT, isFarm } from '../engine/map';
import type { Place } from '../engine/map';
import { linkPoints } from '../engine/queries';
import type { GameState } from '../engine/types';
import { Icon } from './art/Icon';
import { Piece, TileFace } from './art/Piece';
import { DEMAND_NAMES, bonusText, faceOf } from './looks';
import { isMerchant } from './mapLayout';
import { nameOf } from './Players';

export function PlaceCard({
  state,
  place,
  onClose,
}: {
  state: GameState;
  place: Place;
  onClose: () => void;
}): JSX.Element {
  const points = linkPoints(state, place);
  return (
    <Dialog title={PLACE_NAMES[place]} onClose={onClose}>
      <p className="muted">
        Every link that touches this place is worth {points} {points === 1 ? 'point' : 'points'} here
        right now.
      </p>
      {isFarm(place) && (
        <p>Only a brewery card or a wild industry card can build here, never a town card.</p>
      )}
      <ul className="place">
        {(SPACES_AT.get(place) ?? []).map((space) => {
          const tile = state.tiles[space.id];
          if (!tile) {
            return (
              <li key={space.id}>
                <span className="place-icons">
                  {space.accepts.map((i) => (
                    <Piece key={i} id={i} />
                  ))}
                </span>
                <span>Free for a {space.accepts.map((i) => INDUSTRY_NAMES[i].toLowerCase()).join(' or a ')}</span>
              </li>
            );
          }
          const spec = tileSpec(tile.industry, tile.level);
          const goods = tile.industry === 'brewery' ? 'beer' : tile.industry;
          return (
            <li key={space.id}>
              <span className="place-icons">
                <TileFace industry={tile.industry} color={faceOf(tile.owner)} level={tile.level} />
              </span>
              <span>
                <b>
                  {INDUSTRY_NAMES[tile.industry]}, level {tile.level}
                </b>{' '}
                of {nameOf(state, tile.owner)}
                <br />
                {tile.flipped
                  ? `Finished: ${spec.vp} points when the era ends, and ${spec.links} for each link.`
                  : tile.stock > 0
                    ? `Holds ${tile.stock} ${goods}. When it runs out: ${spec.vp} points and income +${spec.income}.`
                    : `Waiting to sell${spec.beer > 0 ? ` with ${spec.beer} beer` : ''}: ${spec.vp} points and income +${spec.income}.`}
              </span>
            </li>
          );
        })}
        {isMerchant(place) &&
          state.merchants
            .filter((m) => m.town === place)
            .map((m, i) => (
              <li key={i}>
                <span className="place-icons">
                  {m.demand === 'none' || m.demand === 'all' ? <Icon id={m.demand === 'all' ? 'sell' : 'map'} /> : <Piece id={m.demand} />}
                </span>
                <span>
                  <b>Merchant</b> buying {DEMAND_NAMES[m.demand]}
                  {m.demand !== 'none' && (
                    <>
                      <br />
                      {m.beer
                        ? `Has a beer for the next sale, which also earns ${bonusText(m.town)}.`
                        : 'The beer has been drunk.'}
                    </>
                  )}
                </span>
              </li>
            ))}
      </ul>
      {isMerchant(place) && <p>Coal can be bought and sold by anyone connected to this place.</p>}
      <button className="big" onClick={onClose}>
        Close
      </button>
    </Dialog>
  );
}
