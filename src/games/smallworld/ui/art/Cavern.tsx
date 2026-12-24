// The start screen's illustration: a lit cavern mouth with the races gathered
// on a ledge. Drawn wide; narrow screens crop its sides, so the cast stays
// near the middle of the frame.

import type { JSX } from 'react';
import type { RaceId } from '../../engine/data';
import { CreatureAt } from './Token';
import { SCENERY } from './scenery';

const CAST: { race: RaceId; x: number; y: number; size: number }[] = [
  { race: 'ogres', x: 700, y: 520, size: 190 },
  { race: 'kraken', x: 1090, y: 535, size: 176 },
  { race: 'spiderines', x: 1290, y: 590, size: 150 },
  { race: 'liches', x: 895, y: 500, size: 185 },
  { race: 'flames', x: 1330, y: 715, size: 130 },
  { race: 'lizardmen', x: 1185, y: 670, size: 150 },
  { race: 'ironDwarves', x: 800, y: 660, size: 172 },
  { race: 'shrooms', x: 995, y: 675, size: 160 },
  { race: 'gnomes', x: 660, y: 705, size: 140 },
];

function Prop({
  kind,
  x,
  y,
  scale,
}: {
  kind: 'mushroom' | 'crystal' | 'mine';
  x: number;
  y: number;
  scale: number;
}): JSX.Element {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>{SCENERY[kind]}</g>;
}

export function Cavern(): JSX.Element {
  return (
    <svg className="cavern" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="cave-light" cx="0.58" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#ffe9a6" />
          <stop offset="0.3" stopColor="#f7b45a" />
          <stop offset="0.65" stopColor="#c0603f" />
          <stop offset="1" stopColor="#5d2b3a" />
        </radialGradient>
        <linearGradient id="cave-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98c" />
          <stop offset="1" stopColor="#2c9ccb" />
        </linearGradient>
      </defs>
      <rect width={1600} height={900} fill="url(#cave-light)" />
      {/* far columns */}
      <path
        d="M0 0h1600v250c-40 10-60-60-100-60s-40 130-70 130-30-150-80-160-60 70-90 70-50-120-100-120-50 80-90 80-70-110-120-100-60 130-90 130-50-140-100-150-70 110-110 110-60-90-110-80-50 150-80 150-50-120-100-120-60 150-90 150S60 170 0 200Z"
        fill="#a34a3c"
      />
      <path
        d="M440 900 480 520C486 400 440 260 400 100h190C550 260 512 400 520 520l50 380ZM1310 900l50-350c8-130-20-300-60-450h210c-50 150-80 320-72 450l60 350Z"
        fill="#a34a3c"
      />
      <path d="M300 640h1100l100 260H200Z" fill="url(#cave-water)" />
      <path d="M690 680h120M930 660h160M1160 690h110M560 700h70" stroke="#fff3c9" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
      {/* near arch */}
      <path
        d="M0 0h1600v900h-150c20-120 40-190 10-280-20-70-10-110-40-190-30-90-60-120-90-210-14 60-20 110-40 110s-34-110-70-150c-30-30-60-20-90-50-16 40-22 70-40 70s-30-60-60-80c-60-40-130-30-200-30-20 40-24 80-44 80s-30-60-60-70c-70-14-120 10-170 60-16 50-14 120-36 120s-30-50-46-60c-50 60-70 150-90 230-20 90 10 140-10 230-20 100-10 140 0 220H0Z"
        fill="#5a2a35"
      />
      <path
        d="M0 0h1600v900h-70c10-130 20-230-10-330-30-110-20-210-90-330-20 50-20 90-40 90-24 0-30-120-70-170-50-50-120-40-160-70-20 30-24 60-44 60s-40-50-90-70H620c-60 20-80 90-104 90s-36-50-76-50c-70 40-110 130-140 230-10 60-6 100-26 100-16 0-24-40-34-60-40 100-30 170-60 270-20 80 0 160 10 240H0Z"
        fill="#33202b"
      />
      <Prop kind="crystal" x={1440} y={640} scale={6} />
      <Prop kind="mushroom" x={420} y={690} scale={4.4} />
      {/* ledge */}
      <path
        d="M0 790c120-60 260-20 400-34 160-16 260-40 430-34 190 6 330 50 470 40 120-10 220-50 300-20v158H0Z"
        fill="#241a22"
      />
      {CAST.map((c) => (
        <CreatureAt key={c.race} id={`race-${c.race}`} x={c.x} y={c.y} size={c.size} />
      ))}
      <path
        d="M0 830c160-60 330-30 500-46 180-16 330-10 520 0 210 12 390-20 580 10v106H0Z"
        fill="#150f15"
      />
      <Prop kind="mushroom" x={1510} y={820} scale={3} />
      <Prop kind="crystal" x={480} y={815} scale={2.8} />
    </svg>
  );
}
