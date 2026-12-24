// The stamp each parcel leaves in the album once it is quiet.

import type { JSX } from 'react';
import type { Motif, Parcel } from '../../engine/data';
import { iconPath } from './Icon';

/** Paper, sky and ink of each stamp. */
const INKS: Record<Motif, [string, string, string]> = {
  teapot: ['#f7d9c4', '#e98a6d', '#5c1f2a'],
  lighthouse: ['#cfe6ea', '#4f9fb3', '#12324a'],
  accordion: ['#f3dcae', '#d98b3a', '#5a1d12'],
  cactus: ['#f6e3b0', '#e3a94c', '#1f4d36'],
  umbrella: ['#d9dcec', '#7c8cc0', '#232a5c'],
  fish: ['#cde8dc', '#58ad98', '#0f3f49'],
  chess: ['#ece3d2', '#b59f7c', '#2b211b'],
  balloon: ['#d7ecf5', '#77bfe0', '#a3282b'],
  violin: ['#f1d3b3', '#c4784a', '#431a12'],
  snow: ['#e4eef6', '#8fb3d3', '#24466e'],
  mask: ['#ead3ea', '#b06fb3', '#3f1650'],
  train: ['#dfe0cf', '#8b9c72', '#26331f'],
  telescope: ['#d3d1ea', '#6a63b0', '#1b1644'],
  crown: ['#f7dfa0', '#d9a42e', '#6b1626'],
  cuckoo: ['#f2c7b8', '#cf4a3c', '#2b1220'],
};

/** Paper with a perforated edge, 100 by 120. */
const EDGE = ((): string => {
  const bites = (n: number, dx: number, dy: number): string =>
    Array.from({ length: n }, () => `l${dx * 3} ${dy * 3}a2 2 0 0 0 ${dx * 4} ${dy * 4}l${dx * 3} ${dy * 3}`).join('');
  return `M0 0${bites(10, 1, 0)}${bites(12, 0, 1)}${bites(10, -1, 0)}${bites(12, 0, -1)}Z`;
})();

export function Stamp({ parcel, value, done }: { parcel: Parcel; value: number; done: boolean }): JSX.Element {
  const [paper, sky, ink] = INKS[parcel.motif];
  return (
    <svg viewBox="-3 -3 106 126" className={done ? 'stamp done' : 'stamp'} aria-hidden="true">
      <path d={EDGE} fill="#fdf6e6" />
      <rect x="8" y="8" width="84" height="104" fill={paper} />
      <path d="M8 86V66a42 42 0 0 1 84 0v20Z" fill={sky} />
      <path d="M8 86h84v2.500H8Z" fill={ink} />
      <path d={iconPath(parcel.motif)} fill={ink} transform="translate(21 26) scale(.1133)" />
      <text x="13" y="24" className="stamp-value" fill={ink}>{value}</text>
      <text x="50" y="103" textAnchor="middle" className="stamp-name" fill={ink} textLength={parcel.from.length > 15 ? 76 : undefined} lengthAdjust="spacingAndGlyphs">
        {parcel.from}
      </text>
      {done && (
        <g className="postmark" fill="none" stroke="#1b2b40" strokeWidth="2.600" transform="rotate(-14 66 38)">
          <circle cx="68" cy="36" r="21" />
          <circle cx="68" cy="36" r="14" />
          <path d="M-2 28q8-5 16 0t16 0 15 0M-2 36q8-5 16 0t16 0 15 0M-2 44q8-5 16 0t16 0 15 0" />
          <path d="m60 36 6 6 11-12" strokeWidth="4" />
        </g>
      )}
    </svg>
  );
}
