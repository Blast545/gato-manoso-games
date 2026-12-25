// The painted title and the panel under it, shared by the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from 'gato-manoso-template/ui/HomeLink';
import { mapForPlayerCount } from '../engine/maps';
import { Cavern } from './art/Cavern';
import { MapPreview } from './Board';

const MAP_NAMES: Record<string, string> = {
  'caves-2p': 'The Caves',
  'grottoes-3p': 'The Grottoes',
  'depths-4p': 'The Depths',
  'abyss-5p': 'The Abyss',
};

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="newgame">
      <Cavern />
      <HomeLink />
      <h1>
        Small World
        <span>Underground</span>
      </h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  const map = mapForPlayerCount(seats);
  return (
    <div className="map-choice">
      <MapPreview map={map} />
      <p>
        <b>{MAP_NAMES[map.id] ?? map.id}</b>
        {map.playerCount} players, {map.turns} turns
      </p>
    </div>
  );
}
