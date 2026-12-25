// The title over the sorting room, and the panel under it: the screens before a game.

import type { JSX, ReactNode } from 'react';
import { HomeLink } from 'gato-manoso-template/ui/HomeLink';
import { Cover, CoverTitle } from '../Cover';
import { CREW, TOOL_IDS } from '../engine/data';
import { Portrait } from './art/Crew';

export function StartFrame({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="start">
      <div className="start-art"><Cover /></div>
      <HomeLink />
      <h1><CoverTitle /></h1>
      <div className="setup">{children}</div>
    </div>
  );
}

export function SeatsPreview({ seats }: { seats: number }): JSX.Element {
  return (
    <div className="seats-preview">
      <span className="faces" aria-hidden="true">
        {TOOL_IDS.slice(0, seats).map((t) => <Portrait key={t} tool={t} />)}
      </span>
      <p>
        <b>{seats} on the night shift</b>
        {seats === 2 ? 'You each look after two boxes' : 'You each look after one box'}. The{' '}
        {Object.keys(CREW).length} colleagues and their tools are dealt anew every time.
      </p>
    </div>
  );
}
