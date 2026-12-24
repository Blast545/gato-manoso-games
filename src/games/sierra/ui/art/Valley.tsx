// Sunrise over the valley, with everyone who lives there: the cover on the
// main page and the picture behind the start screen. Drawn wide; both crop its
// sides, so what matters stays in the middle.

import type { JSX } from 'react';

const tree = (x: number, y: number, s: number): string =>
  `M${x} ${y - 150 * s}l${34 * s} ${52 * s}h${-14 * s}l${28 * s} ${48 * s}h${-14 * s}l${26 * s} ${46 * s}h${-120 * s}l${26 * s} ${-46 * s}h${-14 * s}l${28 * s} ${-48 * s}h${-14 * s}Z`;

function Flamingo({ x, y, s }: { x: number; y: number; s: number }): JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`}>
      <path d="M-4 0v-92M14 0v-50l-16-14 12-26" stroke="#c93f69" strokeWidth={5} fill="none" strokeLinejoin="round" />
      <path d="M-44-110c2-26 28-40 54-32 22 6 40 26 50 44-26 14-60 22-82 14-14-4-22-14-22-26Z" fill="#f0648b" />
      <path d="M0-120c20-6 42 4 58 22-20 8-46 10-58-2Z" fill="#c93f69" />
      <path d="M-34-112c-30-14-6-58-20-84-8-14-28-14-36 0" stroke="#f77fa1" strokeWidth={14} fill="none" strokeLinecap="round" />
      <circle cx={-86} cy={-194} r={14} fill="#f77fa1" />
      <path d="M-94-204c-12 2-20 12-20 22l9 2c4-6 9-8 16-8Z" fill="#ffe3d0" />
      <path d="M-114-183c-1 8 1 15 6 19 3-6 5-10 5-16Z" fill="#232129" />
      <circle cx={-85} cy={-198} r={3} fill="#232129" />
    </g>
  );
}

export function Valley({ className }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sierra-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0dc" />
          <stop offset="0.35" stopColor="#ffe9b8" />
          <stop offset="0.6" stopColor="#ffb98a" />
        </linearGradient>
        <linearGradient id="sierra-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fd6d6" />
          <stop offset="1" stopColor="#1f7f95" />
        </linearGradient>
      </defs>
      <rect width={1600} height={900} fill="url(#sierra-sky)" />
      <circle cx={930} cy={410} r={86} fill="#fffbe0" />
      <path d="M0 520 180 380l90 70 170-190 130 150 120-190 170 230 110-90 160 160 130-130 180 170 160-110v400H0Z" fill="#a9b4dc" />
      <path d="M690 220 860 450l-46 6-34-40-34 44-46-50-42 40-30-40-34 20Z" fill="#fff" />
      <path d="M440 260 560 398l-34 10-32-28-32 34-34-32-42 16-36-10Z" fill="#fff" />
      <path d="M690 220 860 450l110-90 160 160H720c30-90-50-180-30-300Z" fill="#7f8dc0" opacity={0.35} />

      {/* the canyon */}
      <path d="M1010 640l24-90 20-98h56l12-46h130l14 46h60l10-70h150l14 70h100v188Z" fill="#c9583a" />
      <path d="M1110 452l12-46h130l14 46ZM1326 452l10-70h150l14 70Z" fill="#a63f2c" />
      <path d="M1043 506h207l16 22h334v26h-567Z" fill="#e98a5b" />

      {/* the grassland and the forest */}
      <path d="M0 560c220-70 420-60 640-10s440 60 960 10v240H0Z" fill="#f3c64c" />
      <path d="M420 640c300-90 700-50 1180-60v220H420Z" fill="#dfa52f" />
      <path d={[tree(60, 600, 1), tree(170, 590, 1.1), tree(290, 600, 0.95), tree(395, 585, 0.95), tree(490, 592, 0.7)].join('')} fill="#2f8057" />
      <path d={[tree(0, 690, 1.3), tree(120, 690, 1.4), tree(250, 690, 1.25), tree(370, 680, 1.2), tree(476, 672, 0.9)].join('')} fill="#17553a" />

      {/* a puma on the hill */}
      <g transform="translate(1010 612)">
        <path d="M-96 4c-14-30 0-62 34-66 30-4 66-2 88 2l22-20 10 14 12-14 8 20c16 8 20 28 8 40-10 8-22 8-32 6v18Z" fill="#c8823c" />
        <path d="M-92-6c-40 6-60-8-54-34" stroke="#c8823c" strokeWidth={13} fill="none" strokeLinecap="round" />
        <circle cx={-146} cy={-44} r={8} fill="#5a3218" />
        <path d="M74-34c8 0 14 4 13 10s-8 9-15 8Z" fill="#fff4e0" />
        <path d="M80-36h8l-3 6Z" fill="#4a2020" />
        <circle cx={66} cy={-44} r={3.5} fill="#25301c" />
        <path d="M-40 6c4-14 20-20 34-14M36 6c0-10 10-16 22-12" stroke="#96591f" strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>

      {/* the lagoon */}
      <path d="M0 690c260-50 480 4 760-18s540-28 840 6v222H0Z" fill="url(#sierra-water)" />
      <path
        d="M470 720h120M640 752h90M980 716h150M1090 760h100M520 838h110M900 862h180M1240 800h160M200 780h140"
        stroke="#e2fbf8"
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.75}
      />
      <Flamingo x={690} y={744} s={0.88} />
      <Flamingo x={590} y={790} s={1.08} />

      {/* the capybara takes its bath */}
      <g transform="translate(890 812)">
        <path d="M-96 6c-14-40-8-86 40-92 14-14 40-14 52 2 60 0 136 14 158 90Z" fill="#a8713f" />
        <path d="M-96 6c-12-34-10-64 8-80 18 4 26 24 22 46-2 14-8 26-14 34Z" fill="#7b4d2f" />
        <path d="M60-70c50 8 82 30 94 76H40c30-20 36-48 20-76Z" fill="#8a5a38" />
        <path d="M-90-44c4-6 10-6 14 0M-86-14c10 6 20 6 28 0" stroke="#3a2214" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M-42-54c6 6 14 6 20 0" stroke="#2a180e" strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M0-82c-2-14 12-20 20-12 6 8 2 18-8 22Z" fill="#6d4228" />
        <circle cx={-32} cy={-108} r={20} fill="#f59a23" />
        <path d="M-32-126c6-12 18-12 24-6-6 10-16 12-24 6Z" fill="#3c8a44" />
        <path d="M-150 8h340M-120 24h270" stroke="#e2fbf8" strokeWidth={7} strokeLinecap="round" />
      </g>

      {/* a condor over the peaks */}
      <g transform="translate(700 330) rotate(-8)">
        <path d="M0 0c-30-26-80-34-126-18l-16-10 6 16-18 0 14 12-14 6 22 4c40-6 80 4 116 20ZM0 0c34-22 84-26 130-6l17-8-7 15 18 2-15 10 13 8-22 2c-42-10-84-4-118 10Z" fill="#262a3a" />
        <path d="M-14 2c8-8 24-8 32 0l-4 34 10 18h-42l8-18Z" fill="#262a3a" />
        <circle cx={2} cy={0} r={11} fill="#fff" />
        <circle cx={2} cy={-11} r={8} fill="#c9675a" />
      </g>

      {/* a toucan in a tree */}
      <path d="M1600 640c-60-10-90-120-240-130-70-6-120 10-190-6 60-8 120-20 190-14 110 8 170 60 240 70Z" fill="#6b4630" />
      <path d="M1180 508c-30-26-66-20-80 0 26 14 56 16 80 0ZM1240 490c-10-34-44-48-68-36 10 28 38 42 68 36ZM1270 512c-6 34-38 52-64 44 6-30 32-48 64-44Z" fill="#2f8057" />
      <g transform="translate(1330 440) scale(2.1)">
        <path d="M-14 24C-18 0-10-26 6-28c18-2 24 16 18 32-6 14-14 20-14 30l4 30-14 4Z" fill="#1d2530" />
        <path d="M-10-10c2-8 8-10 14-8 6 4 6 14 0 20-6 4-14 0-14-12Z" fill="#fffbe8" />
        <path d="M-2-24c-14-6-32-2-38 12-1 6 0 9 2 11 8-7 20-6 32-6 6-3 8-12 4-17Z" fill="#f5892a" />
        <path d="M-40-12c-1 6 0 9 2 11 2-2 5-4 8-5-2-4-2-7-1-10-4 0-7 2-9 4Z" fill="#1d2530" />
        <circle cx={7} cy={-19} r={5} fill="#35a7d8" />
        <circle cx={7} cy={-19} r={2.6} fill="#10151c" />
      </g>

      {/* reeds in front */}
      <path
        d="M470 900c0-60 10-100 24-130M500 900c0-50-10-90-22-116M1130 900c0-60 8-110 26-140M1160 900c0-40-8-80-22-104M700 900c0-30 6-50 14-66M1010 900c0-34-6-56-16-74"
        stroke="#17553a"
        strokeWidth={9}
        fill="none"
        strokeLinecap="round"
      />
      <path d="M494 770c-8-22-4-44 6-60 10 18 8 42-6 60ZM1156 760c-8-22-2-46 8-62 10 20 6 44-8 62ZM478 784c-10-16-10-34-4-50 10 12 12 32 4 50Z" fill="#8a4a26" />
    </svg>
  );
}
