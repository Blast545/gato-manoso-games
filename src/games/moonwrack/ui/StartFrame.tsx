// The title over the drowned city, and the panel under it: the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from 'gato-manoso-template/ui/HomeLink';
import { Cover, CoverTitle } from '../Cover';
import { GOAL, SHORE } from '../engine/data';

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="start">
      <Cover />
      <HomeLink />
      <h1>
        <CoverTitle />
      </h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  const landmarks = (SHORE[seats] ?? []).reduce((a, b) => a + b, 0);
  return (
    <p className="seats-preview">
      <b>{seats} players</b>
      {landmarks} landmarks to claim, first to {GOAL} points
    </p>
  );
}
