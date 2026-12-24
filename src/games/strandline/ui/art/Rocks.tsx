// Tiles: rock with a pool in it. A tile is drawn around 0,0 and is 100 wide.

import type { JSX } from 'react';
import { CREATURES, DOWN, LEFT, RIGHT, UP } from '../../engine/data';
import type { Creature } from '../../engine/data';
import { CREATURE_NAME } from '../looks';
import { CREATURE_ART } from './Creatures';

const SIDES = [UP, RIGHT, DOWN, LEFT];

/** What the pictures below refer to. One per page is enough. */
export function Defs(): JSX.Element {
  return (
    <svg className="defs" aria-hidden="true">
      <defs>
        {CREATURES.map((c) => {
          const Art = CREATURE_ART[c];
          return (
            <g key={c} id={`strandline-${c}`}>
              <Art />
            </g>
          );
        })}
        <g id="strandline-pearl">
          <circle r="9" fill="#fff" stroke="#8d7f9c" strokeWidth="1.6" />
          <path d="M-5 3a6 6 0 0 0 10 1" stroke="#e3bfd9" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="-3" cy="-3.4" r="2.2" fill="#bfe6ee" />
        </g>
        <g id="strandline-oyster">
          <path d="M-14 1C-14-10-6-15 0-15S14-10 14 1Z" fill="#e8d3bd" stroke="#4a3a4e" strokeWidth="2" />
          <path d="M-7-10l3 10M0-13V0M7-10L4 0" stroke="#b795a0" strokeWidth="2" />
          <path d="M-14 3C-12 12-6 14 0 14S12 12 14 3Z" fill="#cdb0a4" stroke="#4a3a4e" strokeWidth="2" />
          <use href="#strandline-pearl" y="1" transform="scale(.72)" />
        </g>
        <g id="strandline-shell">
          <path d="M-12 4C-11 11-6 13 0 13S11 11 12 4Z" fill="#dcc4bd" stroke="#4a3a4e" strokeWidth="2" />
        </g>
      </defs>
    </svg>
  );
}

export function Pearl({ n }: { n?: number }): JSX.Element {
  return (
    <svg className="pearl" viewBox="-11 -11 22 22" aria-label={n === undefined ? 'pearl' : undefined} aria-hidden={n !== undefined}>
      <use href="#strandline-pearl" />
    </svg>
  );
}

export const CreatureIcon = ({ creature }: { creature: Creature }): JSX.Element => (
  <svg className="token" viewBox="-34 -34 68 68" role="img" aria-label={CREATURE_NAME[creature]}>
    <use href={`#strandline-${creature}`} />
  </svg>
);

export interface Look {
  mouths: number;
  oyster: boolean;
  creature?: Creature | null;
  /** Mouths against rock or the edge of the shore. */
  blocked?: number;
  /** The pool has no way out left. */
  closed?: boolean;
  /** Varies the rock from place to place. */
  grain?: number;
}

const SPECKS = [
  'M-41-30h6M-32-41h4M34 39h7M41 28h3M-40 36h5M38-40h4',
  'M-38-40h7M-43-31h3M40-30h4M31-42h5M-33 41h6M39 40h5',
  'M-42-36h4M33-39h8M-41 30h3M-36 40h7M41 34h3M30 42h4',
];

export function Rock({ mouths, oyster, creature = null, blocked = 0, closed = false, grain = 0 }: Look): JSX.Element {
  const channels = SIDES.flatMap((side, i) => (mouths & side ? [`M0 0V-50`].map((d) => ({ d, turn: i * 90 })) : []));
  const water = closed ? '#0f8fa6' : '#4fd0d2';
  const layer = (color: string, width: number, radius: number): JSX.Element => (
    <g fill={color} stroke={color} strokeWidth={width}>
      <circle r={radius} stroke="none" />
      {channels.map(({ d, turn }) => (
        <path key={turn} d={d} transform={`rotate(${turn})`} />
      ))}
    </g>
  );
  return (
    <>
      <path d="M-50-50H50V50H-50Z" fill={['#6d6183', '#73678a', '#675b7c'][grain % 3]} />
      <path d={SPECKS[grain % 3]} stroke="#a99cbd" strokeWidth="3" strokeLinecap="round" />
      {layer('#4a3f60', 48, 40)}
      {layer('#f3d3a6', 41, 36.5)}
      {layer(water, 32, 32)}
      <path d="M-22-13a26 26 0 0 1 15-12M23 12a26 26 0 0 1-9 11" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" fill="none" />
      {SIDES.map(
        (side, i) =>
          (mouths & blocked & side) !== 0 && (
            <g key={side} transform={`rotate(${i * 90})`} fill="#4a3f60">
              <circle cx="-12" cy="-45" r="7" fill="#8d80a4" />
              <circle cx="12" cy="-45" r="7.5" fill="#83769b" />
              <circle cx="0" cy="-44" r="8" fill="#a092b6" />
            </g>
          ),
      )}
      {oyster && <use href={closed ? '#strandline-shell' : '#strandline-oyster'} transform="translate(35 -35)" />}
      {creature && <use href={`#strandline-${creature}`} />}
    </>
  );
}
