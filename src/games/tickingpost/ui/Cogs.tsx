// The boxes on the table and the cogs in them.

import type { CSSProperties, JSX, ReactNode } from 'react';
import { isOpen, ordinal } from '../engine/actions';
import type { Box, Cog, Tie } from '../engine/types';
import { gearPath } from './art/gear';
import { listed, numberColor, shortly } from './looks';

const TEETH = gearPath(12, 47, 38);

export type Spot = `${number}:${number}`;
export const spot = (box: number, at: number): Spot => `${box}:${at}`;

/** The numbers a hidden cog may have, as far as its notes say. */
export function noted(cog: Cog, top: number): number[] {
  return Array.from({ length: top }, (_, i) => i + 1).filter(
    (n) => n >= cog.lo && n <= cog.hi && !cog.not.includes(n),
  );
}

export interface CogsView {
  top: number;
  mine: (box: Box) => boolean;
  /** Cogs that can be tapped to go on with what the player is doing. */
  targets: ReadonlySet<Spot>;
  picked: ReadonlySet<Spot>;
  /** Cogs that the last move touched. */
  recent: ReadonlySet<Spot>;
  recentKind: string;
  /** What a hidden cog may be; null while unknown. */
  options: (box: number, at: number) => readonly number[] | null;
  onCog: (box: number, at: number) => void;
  /** While tying: called with the left cog of the pair. */
  onTie: ((box: number, at: number) => void) | null;
  canTie: (box: number, at: number) => boolean;
}

export function BoxRow({ box, index, view, label }: { box: Box; index: number; view: CogsView; label: ReactNode }): JSX.Element {
  const mine = view.mine(box);
  return (
    <section className={mine ? 'box mine' : 'box'} data-testid={`box-${index}`}>
      {label}
      <div className="cogs" style={{ '--count': box.cogs.length } as CSSProperties}>
        {box.cogs.map((cog, at) => (
          <CogCell key={at} box={box} index={index} cog={cog} at={at} mine={mine} view={view} />
        ))}
      </div>
    </section>
  );
}

/** Twine between two cogs: knotted when they are equal, snapped when they are not. */
function Twine({ tie }: { tie: Tie }): JSX.Element {
  const label = tie === 'same' ? 'The same number' : 'Different numbers';
  const rope =
    tie === 'same'
      ? 'M4 10H36M20 10m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0'
      : 'M3 10H12L17 4M12 10 17 16M37 10H28L23 4M28 10 23 16';
  return (
    <svg className={`twine ${tie}`} viewBox="0 0 40 20" role="img" aria-label={label}>
      <title>{label}</title>
      <path d={rope} className="edge" />
      <path d={rope} />
    </svg>
  );
}

function CogCell({ box, index, cog, at, mine, view }: { box: Box; index: number; cog: Cog; at: number; mine: boolean; view: CogsView }): JSX.Element {
  const id = spot(index, at);
  const shown = cog.n > 0;
  const options = shown ? null : view.options(index, at);
  const notes = noted(cog, view.top);
  // Under your own cogs: what the notes on them tell the others.
  const caption = shown
    ? mine && !isOpen(cog) && notes.length < view.top ? shortly(notes) : ''
    : options && options.length < view.top ? shortly(options) : '';
  const recent = view.recent.has(id);
  const classes = [
    'cog',
    cog.stopped ? 'stopped' : 'running',
    shown ? 'face' : 'back',
    cog.inked && !cog.stopped ? 'inked' : '',
    view.targets.has(id) ? 'target' : '',
    view.picked.has(id) ? 'picked' : '',
    recent ? `recent was-${view.recentKind}` : '',
  ];
  const tie = box.ties[at];
  const name = shown
    ? `${ordinal(at)} cog: ${cog.n}${cog.stopped ? ', stopped' : ''}${cog.inked && !cog.stopped ? ', stamped' : ''}`
    : `${ordinal(at)} cog, hidden${options && options.length < view.top ? `, can be ${listed(options)}` : ''}`;
  return (
    <div className="cell">
      <button
        className={classes.filter(Boolean).join(' ')}
        onClick={() => view.onCog(index, at)}
        aria-label={name}
        aria-pressed={view.picked.has(id)}
        data-testid={`cog-${index}-${at}`}
      >
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <path className="teeth" d={TEETH} fill={shown && !cog.stopped ? numberColor(cog.n) : undefined} style={{ animationDelay: `${-at * 0.37}s` }} />
          <circle className="hub" r="27" />
          {shown ? (
            <text className="digit" y="13" textAnchor="middle">{cog.n}</text>
          ) : (
            <path className="slot" d="M-13-3.500h26v7h-26Z" transform={`rotate(${(at * 47) % 180})`} />
          )}
        </svg>
      </button>
      <span className={options?.length === 1 ? 'caption sure' : 'caption'}>{caption}</span>
      {tie && <Twine tie={tie} />}
      {view.onTie && mine && view.canTie(index, at) && (
        <button className="tie-here" onClick={() => view.onTie?.(index, at)} aria-label={`Tie the ${ordinal(at)} cog to the ${ordinal(at + 1)}`} data-testid={`tie-${index}-${at}`}>
          +
        </button>
      )}
    </div>
  );
}
