// Choosing a parcel: an album with a stamp for each, postmarked once defused.

import { useState } from 'react';
import type { JSX } from 'react';
import { COST, PARCELS } from '../engine/data';
import type { Parcel } from '../engine/data';
import { Stamp } from './art/Stamp';
import { album } from './memory';
import { plural } from './looks';

/** What is special about a parcel, in the players' words. */
export function conditions(p: Parcel): string[] {
  return [
    `Numbers 1 to ${p.top}`,
    ...(p.inked ? [`${p.inked} cogs are stamped from the start`] : []),
    ...(p.touchy ? [`${plural(p.touchy, 'touchy number')}: a wrong call that lands on one costs ${COST.touchy} minutes`] : []),
    ...(p.seals?.length === 1 ? [`One number stays sealed until ${p.seals[0]} others are finished`] : []),
    ...((p.seals?.length ?? 0) > 1 ? [`Sealed numbers, opened after ${p.seals?.join(', then ')} are finished`] : []),
    ...(p.fast ? ['The clock loses two minutes a round, not one'] : []),
    ...(p.noTies ? ['Nobody can tie strings'] : []),
    ...(p.noHints ? ['A wrong call is only a “no”, not higher or lower'] : []),
    ...(p.flips ? ['A box may run from high to low, and only its owner knows'] : []),
    p.coming > 0
      ? `${plural(p.shelf, 'tool')} on the shelf, and ${p.coming} more as you finish numbers`
      : `${plural(p.shelf, 'tool')} on the shelf`,
  ];
}

export function Album({
  players,
  waitingFor,
  onOpen,
}: {
  players: number;
  /** Who chooses, when it is somebody else. */
  waitingFor: string | null;
  onOpen: (parcel: string) => void;
}): JSX.Element {
  const [done] = useState(album);
  const next = PARCELS.find((p) => !done.includes(p.id)) ?? PARCELS[0];
  const [chosen, setChosen] = useState(next);
  if (!chosen) return <></>;
  return (
    <div className="album">
      <div className="album-page">
        <h2>{waitingFor ? `${waitingFor} picks a parcel` : 'Which parcel do you open?'}</h2>
        <p className="muted">
          {done.length === 0
            ? 'Start with the first. They get harder.'
            : done.length === PARCELS.length
              ? 'Your album is full. Midnight is quiet again.'
              : `${done.length} of ${PARCELS.length} stamps in your album`}
        </p>
        <ul className="stamps">
          {PARCELS.map((p, i) => (
            <li key={p.id}>
              <button
                className={p === chosen ? 'chosen' : ''}
                aria-pressed={p === chosen}
                aria-label={`${i + 1}. ${p.title}${done.includes(p.id) ? ', in your album' : ''}`}
                onClick={() => setChosen(p)}
                data-testid={`parcel-${p.id}`}
              >
                <Stamp parcel={p} value={i + 1} done={done.includes(p.id)} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="docket" data-testid="docket">
        <h3>{chosen.title}</h3>
        <p>{chosen.story}</p>
        <ul>
          <li><b>{chosen.minutes[players - 2]} minutes to midnight</b></li>
          {conditions(chosen).map((c) => <li key={c}>{c}</li>)}
        </ul>
        {!waitingFor && (
          <button className="primary" onClick={() => onOpen(chosen.id)} data-testid="open-parcel">
            Open this parcel
          </button>
        )}
      </div>
    </div>
  );
}
