// Scenery that tells the terrains apart by shape as well as by colour. Each
// drawing is centred on 0,0 and about 34 units wide on a 40-unit map cell.

import type { JSX } from 'react';
import type { Terrain } from '../../engine/data';

const INK = '#1c1411';

export const SCENERY: Record<Terrain, JSX.Element | null> = {
  mushroom: (
    <g stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <ellipse cx={0} cy={13} rx={16} ry={3} fill="#1f5230" stroke="none" opacity={0.6} />
      <path d="M7 1c-1 5-1 9-2 12h7c-1-4-1-7-1-12Z" fill="#f6e7c6" />
      <path d="M9-7C2-7-1-3-1 2c5 2 15 2 19 0 0-5-3-9-9-9Z" fill="#ffb545" />
      <path d="M-9-2c0 6 0 11-2 15h11c-2-5-2-9-2-15Z" fill="#fff3d6" />
      <path d="M-5-15c-8 0-13 6-13 13 7 3 20 3 26 0 0-8-5-13-13-13Z" fill="#ff8a5b" />
      <path d="M0-14c6 2 8 7 8 12-3 1-5 2-8 2 2-5 2-10 0-14Z" fill="#d9603c" stroke="none" />
      <circle cx={-9} cy={-6} r={2} fill="#fff3d6" stroke="none" />
      <circle cx={-2} cy={-10} r={1.6} fill="#fff3d6" stroke="none" />
    </g>
  ),
  crystal: (
    <g stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <ellipse cx={0} cy={12} rx={16} ry={3.5} fill="#3d2069" stroke="none" opacity={0.6} />
      <path d="M-14 12-17 1l4-6 6 5 2 12ZM6 12l2-13 5-4 4 6-4 11Z" fill="#c99bff" />
      <path d="M9 12l3-14 1-3 4 6-4 11Z" fill="#8d58d8" stroke="none" />
      <path d="M-7 13-9-9l7-8 8 7-1 23Z" fill="#ecd6ff" />
      <path d="M-1 13-2-17l8 7-1 23Z" fill="#a86ff0" stroke="none" />
      <path d="M-9-9l7 4 8-5M-2-5l1 18" fill="none" strokeWidth={0.9} />
    </g>
  ),
  mine: (
    <g stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <path d="M-17 13C-17-3-10-15 0-15S17-3 17 13Z" fill="#a8672a" />
      <path d="M4-14C13-11 17-1 17 13H9C11 2 9-8 4-14Z" fill="#7d4717" stroke="none" />
      <path d="M-9 13V-3H9v16Z" fill="#23140c" />
      <path d="M-12 13V-3h4v16ZM8 13V-3h4v16ZM-14-7h28v5h-28Z" fill="#f0c98a" />
      <path d="M-6 13-3 5h6l3 8Z" fill="#6d5a48" stroke="none" />
      <path d="M-4 8h8M-5 11H5" stroke="#cbb79a" />
      <circle cx={-14} cy={11} r={3} fill="#ffd84a" />
      <circle cx={14.5} cy={11.5} r={2.5} fill="#ffd84a" />
    </g>
  ),
  mud: (
    <g stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <path d="M-17 4c0-7 9-9 17-8S17-3 17 4s-8 9-17 9S-17 10-17 4Z" fill="#4d2a1c" />
      <path d="M-13 4c0-5 7-6 13-5s13 0 13 5-7 6-13 6-13-1-13-6Z" fill="#a5673f" stroke="none" />
      <circle cx={-5} cy={1} r={5} fill="#c98a5b" />
      <path d="M-8-1c1-2 2-2 4-2" fill="none" stroke="#f0c39b" strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={6} cy={4} r={3.3} fill="#c98a5b" />
      <circle cx={3} cy={-8} r={2.3} fill="#c98a5b" />
    </g>
  ),
  blackMountain: (
    <g stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <path d="M2 13 11-6l8 19Z" fill="#8b94a8" />
      <path d="M11-6l8 19h-6Z" fill="#525a6e" stroke="none" />
      <path d="M-18 13-4-17 9 13Z" fill="#a9b2c4" />
      <path d="M-4-17 9 13H-1L1 3l-6-6Z" fill="#5d667b" stroke="none" />
      <path d="M-9-6l4-11 5 11-3-2-2 4-2-4Z" fill="#f4f7ff" strokeWidth={0.9} />
    </g>
  ),
  river: (
    <g fill="none" strokeLinecap="round" strokeWidth={2.2}>
      <path d="M-14-6c4-4 7-4 10 0s7 4 10 0" stroke="#c9f1ff" />
      <path d="M-6 3c4-4 7-4 10 0s7 4 10 0" stroke="#8fdcf7" />
      <path d="M-13 11c3-3 5-3 7 0s5 3 7 0" stroke="#8fdcf7" />
    </g>
  ),
  chasm: null,
};
