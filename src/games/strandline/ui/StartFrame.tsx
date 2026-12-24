// The title over the shore at low tide, and the panel under it: the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from '../../../shared/ui/HomeLink';
import { ROUNDS } from '../engine/data';
import { Seascape } from './art/Seascape';

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="start">
      <Seascape className="seascape" />
      <HomeLink />
      <h1>Strandline</h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  return (
    <p className="seats-preview">
      <b>{seats === 1 ? 'Just you' : `${seats} players`}</b>
      {seats === 1 ? `${ROUNDS} quick turns to build your best shore` : `${ROUNDS} quick turns each`}
    </p>
  );
}
