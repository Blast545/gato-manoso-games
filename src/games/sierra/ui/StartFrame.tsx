// The title over the valley at sunrise, and the panel under it: the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from 'gato-manoso-template/ui/HomeLink';
import { ROUNDS } from '../engine/data';
import { Valley } from './art/Valley';

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="start">
      <Valley className="valley" />
      <HomeLink />
      <h1>Sierra Mansa</h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  return (
    <p className="seats-preview">
      <b>{seats === 1 ? 'Just you' : `${seats} players`}</b>
      {seats === 1
        ? `${ROUNDS} turns to make the best land you can`
        : `${ROUNDS} turns each, about ${seats * 6} minutes`}
    </p>
  );
}
