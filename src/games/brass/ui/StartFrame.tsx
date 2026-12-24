// The title over a town at dusk, and the panel under it: the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from '../../../shared/ui/HomeLink';
import { ROUNDS } from '../engine/data';
import { fullDeck } from '../engine/setup';
import { Townscape } from './art/Townscape';

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="start">
      <Townscape />
      <HomeLink />
      <h1>
        Brass
        <span>Birmingham</span>
      </h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  return (
    <p className="seats-preview">
      <b>{seats} players</b>
      Two eras of {ROUNDS[seats]} rounds, {fullDeck(seats).length} cards in the deck
    </p>
  );
}
