// The start screen's picture: mills and chimneys along a canal at dusk.

import type { JSX } from 'react';

interface Mill {
  x: number;
  w: number;
  h: number;
  /** Chimneys: distance from the left edge and height above the roof. */
  stacks: readonly (readonly [number, number])[];
}

const FAR: readonly Mill[] = [
  { x: 20, w: 150, h: 110, stacks: [[30, 120]] },
  { x: 230, w: 190, h: 90, stacks: [[40, 150], [140, 110]] },
  { x: 500, w: 130, h: 120, stacks: [[60, 130]] },
  { x: 760, w: 210, h: 95, stacks: [[50, 160], [150, 120]] },
  { x: 1060, w: 160, h: 115, stacks: [[90, 140]] },
  { x: 1300, w: 200, h: 90, stacks: [[60, 150]] },
];
const NEAR: readonly Mill[] = [
  { x: -30, w: 260, h: 190, stacks: [[70, 190], [190, 130]] },
  { x: 290, w: 180, h: 130, stacks: [[120, 170]] },
  { x: 1010, w: 200, h: 140, stacks: [[50, 200]] },
  { x: 1240, w: 300, h: 200, stacks: [[80, 170], [220, 210]] },
];
const GROUND = 640;

function MillShape({ mill, color, lit }: { mill: Mill; color: string; lit: boolean }): JSX.Element {
  const { x, w, h, stacks } = mill;
  const top = GROUND - h;
  const teeth = Math.round(w / 46);
  const step = w / teeth;
  const roof = Array.from({ length: teeth }, (_, i) => `L${x + i * step} ${top - 26}L${x + (i + 1) * step} ${top}`);
  const windows = lit
    ? Array.from({ length: Math.floor((h - 30) / 38) }, (_, row) =>
        Array.from({ length: Math.floor((w - 24) / 26) }, (_, col) => ({
          x: x + 16 + col * 26,
          y: top + 18 + row * 38,
          on: (row * 7 + col * 5 + Math.round(x)) % 4 !== 0,
        })),
      ).flat()
    : [];
  return (
    <g>
      {stacks.map(([dx, up]) => (
        <path
          key={dx}
          d={`M${x + dx - 11} ${top}L${x + dx - 7} ${top - up}h14L${x + dx + 11} ${top}ZM${x + dx - 10} ${top - up - 7}h20v9h-20Z`}
          fill={color}
        />
      ))}
      <path d={`M${x} ${GROUND}V${top}${roof.join('')}V${GROUND}Z`} fill={color} />
      {windows.map((pane) => (
        <path
          key={`${pane.x}-${pane.y}`}
          d={`M${pane.x} ${pane.y + 20}v-13a5.5 5.5 0 0 1 11 0v13Z`}
          fill={pane.on ? '#ffc469' : '#3b2a2c'}
        />
      ))}
    </g>
  );
}

function Smoke({ x, y, k }: { x: number; y: number; k: number }): JSX.Element {
  return (
    <path
      d={`M${x} ${y}c-14 -30 22 -40 14 -72s34 -44 62 -58s60 -10 92 -34c-16 40 -56 40 -84 58s-30 34 -46 52s-20 34 -38 54Z`}
      fill="#f3c9a0"
      opacity={k}
    />
  );
}

export function Townscape(): JSX.Element {
  return (
    <svg className="townscape" viewBox="0 0 1500 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3440" />
          <stop offset="0.42" stopColor="#6d5a55" />
          <stop offset="0.68" stopColor="#d98a4b" />
          <stop offset="0.72" stopColor="#f1b365" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8713f" />
          <stop offset="0.35" stopColor="#4c4140" />
          <stop offset="1" stopColor="#14191b" />
        </linearGradient>
      </defs>
      <rect width="1500" height="900" fill="url(#dusk)" />
      <circle cx="830" cy="600" r="76" fill="#ffe1a3" />
      <path d="M0 610Q220 540 480 590T980 575T1500 590V700H0Z" fill="#8a5a42" />
      {FAR.map((m) => (
        <MillShape key={m.x} mill={m} color="#6b443a" lit={false} />
      ))}
      <Smoke x={270} y={394} k={0.35} />
      <Smoke x={810} y={378} k={0.4} />
      <Smoke x={1150} y={378} k={0.3} />
      {NEAR.map((m) => (
        <MillShape key={m.x} mill={m} color="#2b1e20" lit />
      ))}
      <Smoke x={40} y={252} k={0.5} />
      <Smoke x={410} y={332} k={0.45} />
      <Smoke x={1060} y={292} k={0.5} />
      <rect y={GROUND} width="1500" height="260" fill="url(#water)" />
      <path d="M0 640H1500V655H0Z" fill="#1c1416" />
      {[[700, 690, 260], [760, 722, 170], [715, 758, 240], [790, 800, 120], [1290, 712, 150], [330, 740, 90]].map(
        ([x, y, w]) => (
          <rect key={y} x={x} y={y} width={w} height="5" rx="2.5" fill="#ffd08a" opacity="0.5" />
        ),
      )}
      {/* A narrowboat on its way to market. */}
      <g transform="translate(110 690)">
        <path d="M0 22H330L312 50H26Z" fill="#160f11" />
        <path d="M70 22V-6H250V22Z" fill="#8f2f25" />
        <path d="M64 -6H256V-13H64Z" fill="#d9a24c" />
        {[90, 130, 170, 210].map((x) => (
          <rect key={x} x={x} y="2" width="20" height="12" rx="2" fill="#ffc469" />
        ))}
        <path d="M268 22V-22h10V22Z" fill="#160f11" />
      </g>
    </svg>
  );
}
