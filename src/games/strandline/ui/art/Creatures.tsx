// The five creatures, drawn around 0,0 to fill a circle of radius 32.

import type { JSX } from 'react';
import type { Creature } from '../../engine/data';

const INK = '#2b1c33';

function Eyes({ y, gap, r = 5 }: { y: number; gap: number; r?: number }): JSX.Element {
  return (
    <>
      {[-gap, gap].map((x) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={r} fill="#fff" />
          <circle cx={r * 0.15} cy={r * 0.15} r={r * 0.6} fill={INK} />
          <circle cx={-r * 0.15} cy={-r * 0.2} r={r * 0.22} fill="#fff" />
        </g>
      ))}
    </>
  );
}

const Crab = (): JSX.Element => (
  <>
    <g fill="none" stroke="#a82a1c" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-16 10l-12 2-3 9M-14 15l-9 6-1 8M16 10l12 2 3 9M14 15l9 6 1 8" />
      <path d="M-15 2l-8-8M15 2l8-8" strokeWidth="6" />
    </g>
    <path d="M-22-6c-10-2-12-14-5-21 0 6 3 8 6 8 0-4 2-8 6-9 4 9 2 20-7 22Z" fill="#ec4a33" stroke="#a82a1c" strokeWidth="1.5" />
    <path d="M22-6c10-2 12-14 5-21 0 6-3 8-6 8 0-4-2-8-6-9-4 9-2 20 7 22Z" fill="#ec4a33" stroke="#a82a1c" strokeWidth="1.5" />
    <path d="M-6-4v-8M6-4v-8" stroke="#a82a1c" strokeWidth="3" />
    <path d="M-22 8C-22-6-10-9 0-9S22-6 22 8 10 23 0 23-22 20-22 8Z" fill="#ec4a33" />
    <path d="M-17 3C-14-4-7-5 0-5S14-4 17 3C10 0-10 0-17 3Z" fill="#ff8a6b" />
    <path d="M-7 13q7 6 14 0" stroke="#7d1c12" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <Eyes y={-13} gap={6} r={4.6} />
  </>
);

const Anemone = (): JSX.Element => (
  <>
    {[
      { n: 14, from: 12, to: 27, width: 8, color: '#b3246f' },
      { n: 14, from: 10, to: 24, width: 6.5, color: '#f0559f', shift: 0.5 },
      { n: 9, from: 6, to: 15, width: 6, color: '#ff94c4' },
    ].map(({ n, from, to, width, color, shift = 0 }) =>
      Array.from({ length: n }, (_, i) => (
        <path
          key={`${color}${i}`}
          d={`M0 ${-from}Q4 ${-(from + to) / 2} 0 ${-to}`}
          transform={`rotate(${((i + shift) * 360) / n})`}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          fill="none"
        />
      )),
    )}
    <circle r="8" fill="#7d1450" />
    <ellipse rx="4.5" ry="2.2" fill="#3d0a2c" />
  </>
);

const Shrimp = (): JSX.Element => (
  <>
    <g fill="none" stroke="#c8283c" strokeLinecap="round">
      <path d="M17-15C24-26 14-31 2-30M18-12C30-18 31-6 29 4" strokeWidth="2" />
      <path d="M8 0l3 10M2 2l1 11M-5 4l-2 10M-12 6l-5 8" strokeWidth="3" />
    </g>
    <path d="M-12 14l-14 4-2 10 11-2 4 6 7-14Z" fill="#c8283c" />
    <path d="M22-12C14-22-4-22-15-11-25-1-24 13-14 21l8-7C-11 8-9 3-3 1 6-2 17 1 22-12Z" fill="#fff6ee" stroke="#c8283c" strokeWidth="1.5" />
    <path d="M1-19l1 19M-9-16l5 18M-17-9L-7 4M-21 2l12 5" stroke="#e8495a" strokeWidth="4.5" fill="none" />
    <circle cx="13" cy="-11" r="4.4" fill={INK} />
    <circle cx="11.8" cy="-12.4" r="1.4" fill="#fff" />
  </>
);

const Octopus = (): JSX.Element => (
  <>
    <g fill="none" stroke="#5a34b0" strokeWidth="7.5" strokeLinecap="round">
      <path d="M-13 8C-20 16-30 10-28 2M13 8c7 8 17 2 15-6" />
      <path d="M-10 12c-2 12-12 16-17 11M10 12c2 12 12 16 17 11" />
      <path d="M-4 13c1 10-3 15-9 16M4 13c-1 10 3 15 9 16" />
    </g>
    <path d="M0-30c14 0 21 10 20 21-1 8-6 10-6 16 0 9-28 9-28 0 0-6-5-8-6-16-1-11 6-21 20-21Z" fill="#8a5ce6" />
    <path d="M-13-16c2-6 7-9 13-9" stroke="#c3a6ff" strokeWidth="4" strokeLinecap="round" fill="none" />
    <circle cx="11" cy="-19" r="2.4" fill="#6b41c4" />
    <circle cx="6" cy="-24" r="1.7" fill="#6b41c4" />
    <path d="M-4 7q4 3.5 8 0" stroke="#3a1f7d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <Eyes y={-3} gap={8} r={5.6} />
  </>
);

const ARM = 'M0-29C5-29 7-20 9-12.4 12-6-12-6-9-12.4-7-20-5-29 0-29Z';
const Starfish = (): JSX.Element => (
  <>
    {[0, 72, 144, 216, 288].map((turn) => (
      <g key={turn} transform={`translate(0 2) rotate(${turn})`}>
        <path d={ARM} fill="#ffb02e" stroke="#c26a08" strokeWidth="1.6" />
        <g fill="#fff0c0">
          <circle cy="-23" r="1.7" />
          <circle cy="-17" r="2" />
        </g>
      </g>
    ))}
    <circle cy="2" r="13" fill="#ffb02e" />
    <path d="M-4 8q4 3.5 8 0" stroke="#8a4704" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <Eyes y={1} gap={5.5} r={4.2} />
  </>
);

export const CREATURE_ART: Record<Creature, () => JSX.Element> = {
  crab: Crab,
  anemone: Anemone,
  shrimp: Shrimp,
  octopus: Octopus,
  starfish: Starfish,
};
