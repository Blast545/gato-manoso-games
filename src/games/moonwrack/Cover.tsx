// Moonwrack on the main page and behind its start screen: the drowned city at
// the lowest tide. Drawn wide and tall; what matters stays in the middle.

import type { JSX } from 'react';
import './cover.css';

const lit = (at: [number, number, number, number][]): string =>
  at.map(([x, y, w, h]) => `M${x} ${y + h}v${w / 2 - h}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`).join('');

/** A lantern hanging at a point, with its light. */
function Lamp({ x, y, s = 1 }: { x: number; y: number; s?: number }): JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cy="12" r="60" fill="url(#mwc-lamp)" />
      <path d="M0-10V0" stroke="#0b1a26" strokeWidth="3" />
      <path d="M-8 0H8l4 24h-24Z" fill="#ffe08a" stroke="#4a2a18" strokeWidth="3" />
    </g>
  );
}

export function Cover(): JSX.Element {
  return (
    <svg className="drowned-city" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="mwc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1a2c" />
          <stop offset="0.5" stopColor="#1f4a63" />
          <stop offset="0.75" stopColor="#5e9a9c" />
        </linearGradient>
        <linearGradient id="mwc-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5f9396" />
          <stop offset="0.35" stopColor="#25505f" />
          <stop offset="1" stopColor="#0b1d2a" />
        </linearGradient>
        <radialGradient id="mwc-lamp">
          <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.95" />
          <stop offset="0.3" stopColor="#ffb648" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb648" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mwc-moon" cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="1" stopColor="#f0d9a0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="900" fill="url(#mwc-sky)" />
      <g fill="#dff1ee">
        {[[90, 90, 3], [210, 190, 2], [330, 70, 2.5], [160, 330, 2], [470, 120, 2], [760, 60, 3], [900, 170, 2], [1040, 90, 2.5], [1120, 240, 2], [980, 300, 2]].map(
          ([x, y, r]) => (
            <circle key={`${x}`} cx={x} cy={y} r={r} opacity="0.8" />
          ),
        )}
      </g>
      <circle cx="600" cy="370" r="270" fill="#fff3cf" opacity="0.1" />
      <circle cx="600" cy="370" r="215" fill="#fff3cf" opacity="0.12" />
      <circle cx="600" cy="370" r="168" fill="url(#mwc-moon)" />
      <g fill="#dcc083" opacity="0.5">
        <circle cx="545" cy="320" r="30" /><circle cx="650" cy="300" r="17" /><circle cx="668" cy="400" r="36" /><circle cx="570" cy="425" r="18" />
      </g>

      {/* Far roofs, then the city that comes up once in a hundred years. */}
      <path d="M0 640V520l60-40 40 40v-70l50-50 50 60v60l70-30v-90l24-70 24 70v80l80 50 60-40 50 40 90-30 70 40 60-60 40 40v-90l36-90 36 90v70l60-40 60 50v-60l50-40 50 50v170Z" fill="#2f6374" />
      <g fill="#143243">
        <path d="M120 690 132 452l-22-6 62-96 66 92-20 8 16 240Z" />
        <path d="M228 690V540h-14l66-60 66 60h-14v150Z" />
        <path d="m392 690-22-300h-18l48-120 62 112-16 2 34 306Z" />
        <path d="M480 690V500q0-74 78-80 78 6 78 80v190Z" />
        <path d="M640 690V560l54-56 54 56v130Z" />
        <path d="m748 690 26-262-14-4 62-104 44 118-14 2-8 250Z" />
        <path d="M852 690V560h-12l64-70 64 70h-12v130Z" />
        <path d="M970 690V470l-12-2q8-70 58-96 50 26 58 96l-12 2v220Z" />
      </g>
      {/* What the sea left on it. */}
      <g fill="none" stroke="#3f7f5c" strokeWidth="9" strokeLinecap="round">
        <path d="M136 460q-16 50 2 90M226 470q14 40 0 84M372 394q-18 44 0 100M474 400q16 60 4 110M484 520q-16 40-4 80M766 440q-14 50-2 96M854 450q14 50 0 110M974 480q-14 46 0 90M1062 480q14 50 2 100M630 510q12 40 0 76" />
      </g>
      <path
        fill="#ffcf73"
        d={lit([
          [158, 470, 24, 42], [150, 560, 26, 46], [192, 566, 24, 42], [258, 560, 22, 40], [294, 560, 22, 40], [398, 340, 20, 36],
          [402, 430, 24, 44], [420, 540, 26, 48], [510, 500, 24, 44], [546, 500, 24, 44], [582, 500, 24, 44], [682, 560, 26, 46],
          [806, 390, 22, 38], [796, 480, 26, 46], [800, 580, 26, 46], [878, 570, 22, 40], [914, 570, 22, 40], [1004, 420, 24, 44],
          [992, 520, 22, 40], [1026, 520, 22, 40],
        ])}
      />
      <path d="M536 690v-66a22 22 0 0 1 44 0v66Z" fill="#ffe08a" />
      <g fill="none" stroke="#0b1a26" strokeWidth="3">
        <path d="M172 420Q270 520 392 380M460 392Q600 470 770 440M850 440q70 70 124 30" />
      </g>
      <Lamp x={246} y={458} s={0.8} />
      <Lamp x={330} y={438} s={0.7} />
      <Lamp x={540} y={436} s={0.8} />
      <Lamp x={680} y={448} s={0.8} />
      <Lamp x={908} y={480} s={0.8} />

      <path d="M0 660q200-26 420 4t420-8 360-2v246H0Z" fill="url(#mwc-sand)" />
      <g stroke="#ffe3a0" strokeLinecap="round" strokeWidth="6" opacity="0.5">
        <path d="M520 712h160M548 736h104M500 762h200M560 790h90M530 820h140" />
        <path d="M170 716h60M400 722h50M806 716h70M1000 722h60" opacity="0.7" />
      </g>
      <g stroke="#a7d6d0" strokeLinecap="round" strokeWidth="4" opacity="0.4">
        <path d="M40 740h170M300 790h140M780 770h190M960 830h180M90 850h130" />
      </g>

      {/* A wrecker sets out, and a cat with its own plans. */}
      <g transform="translate(395 838) scale(1.25)">
        <Lamp x={74} y={-104} s={0.85} />
        <path d="M-34 6q-6-86 22-114h28q28 30 22 114Z" fill="#0b1a26" />
        <path d="M-30-94q30-26 64 2l-6 16q-26-16-50 0Z" fill="#a5392c" />
        <circle cx="4" cy="-116" r="21" fill="#0b1a26" />
        <path d="M-40-122q44-18 88 2-8 8-20 6l-4-24q-20-16-42 0l-4 20q-10 0-18-4Z" fill="#0b1a26" />
        <path d="M22-88q28-6 52-24" stroke="#0b1a26" strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d="M-32-66q-30 4-28 40 16 12 34 4Z" fill="#6b4a2c" />
        <path d="M-58-42q14 6 28 2" stroke="#d9a65a" strokeWidth="3" fill="none" />
      </g>
      <g transform="translate(560 846)" fill="#0b1a26">
        <path d="M-26 0q-6-34 16-46 16-4 22 10l4 36Z" />
        <path d="M-2-40-4-66l12 8h12l12-8-2 26q-14 14-30 0Z" />
        <path d="M-22-6q-34 0-30-28 2-14-8-16" fill="none" stroke="#0b1a26" strokeWidth="8" strokeLinecap="round" />
        <circle cx="8" cy="-46" r="2.800" fill="#ffe08a" /><circle cx="20" cy="-46" r="2.800" fill="#ffe08a" />
      </g>
      <path d="M0 900V850q70-40 150-10t130 60ZM1200 900v-90q-90-20-150 30t-120 60Z" fill="#081621" />
      <g fill="none" stroke="#081621" strokeWidth="12" strokeLinecap="round">
        <path d="M60 850q-24-50 4-90t-8-80M110 846q20-36 0-70M1130 830q26-50 0-96t14-86M1080 850q-16-34 4-62" />
      </g>
    </svg>
  );
}

export function CoverTitle(): JSX.Element {
  return <span className="moonwrack-title">Moonwrack</span>;
}
