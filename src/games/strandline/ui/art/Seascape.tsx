// A rocky shore at low tide, for the start screens and the main page. Drawn
// wide; the pages crop its sides, so what matters is in the middle.

import type { JSX } from 'react';
import { CREATURE_ART } from './Creatures';

const { crab: Crab, anemone: Anemone, octopus: Octopus, starfish: Starfish, shrimp: Shrimp } = CREATURE_ART;

export function Seascape({ className }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="strand-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9f7d" />
          <stop offset=".6" stopColor="#ffd09a" />
          <stop offset="1" stopColor="#fff0c9" />
        </linearGradient>
        <linearGradient id="strand-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ccfc9" />
          <stop offset="1" stopColor="#2f8da6" />
        </linearGradient>
        <linearGradient id="strand-pool" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6fe0da" />
          <stop offset="1" stopColor="#0f7f9b" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#strand-sky)" />
      <circle cx="800" cy="330" r="112" fill="#fff6d8" />
      <g fill="#fff3da" opacity=".7">
        <path d="M250 190h230a26 26 0 0 0-8-51 64 64 0 0 0-118-14 44 44 0 0 0-66 30 20 20 0 0 0-38 35Z" />
        <path d="M1130 150h200a22 22 0 0 0-8-43 54 54 0 0 0-100-12 38 38 0 0 0-56 26 18 18 0 0 0-36 29Z" />
      </g>
      <g stroke="#6d4a63" strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M596 330q16-16 30 0 14-16 30 0M960 296q13-13 24 0 11-13 24 0M664 372q10-10 18 0 8-10 18 0" />
      </g>

      {/* sea stacks */}
      <path d="M330 430l22-150 40-34 46 10 20 66 26 108ZM500 430l16-70 30-16 22 30 12 56Z" fill="#a77488" />
      <path d="M1080 430c4-90 20-150 66-170 60-20 120 6 134 60 12 40 14 80 18 110h-66c0-60-14-92-40-92s-42 34-44 92Z" fill="#9b6a82" />
      <path d="M352 280l40-34 46 10 6 22q-46-14-92 2ZM1112 292c10-18 22-28 34-32 50-16 100-2 122 34-50-22-104-22-156-2Z" fill="#c993a0" />

      <path d="M0 424h1600v300H0Z" fill="url(#strand-sea)" />
      <path d="M690 446h220M720 474h160M750 502h100M770 528h60" stroke="#fff2cf" strokeWidth="9" strokeLinecap="round" opacity=".85" />
      <g stroke="#d9f6f0" strokeWidth="6" strokeLinecap="round" opacity=".7">
        <path d="M120 470h120M360 510h90M1120 480h140M1380 520h110M240 560h140M1210 566h100" />
      </g>
      <path d="M0 566q40-22 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0V640H0Z" fill="#fff" opacity=".8" />

      {/* the rocks */}
      <path d="M0 520l90-40 110 20 60 66 150 24 90-30 110 40 130-22 140 6 120-26 130 40 120-60 80-60 130-16 140 40V900H0Z" fill="#5a4c72" />
      <path d="M0 520l90-40 110 20 60 66 150 24 90-30 110 40 130-22 140 6 120-26 130 40 120-60 80-60 130-16 140 40v30l-140-30-120 18-90 64-120 52-130-32-120 24-140-8-130 24-110-40-90 28-160-26-64-70-96-16-90 36Z" fill="#8a7aa5" />
      <g stroke="#483b5e" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M70 640l60 40 90-10M1330 620l70 50 100-6M60 800l110 30M1410 810l90 26" />
      </g>

      {/* the pools */}
      <path d="M430 700c40-60 190-66 250-34 60 26 170-20 280-6 130 14 230 40 226 104-6 84-200 116-384 114-220 0-420-60-372-178Z" fill="#3d3154" />
      <path d="M446 704c40-46 170-54 236-24 70 28 176-18 276-6 120 14 212 40 208 92-6 70-190 98-364 96-206-2-392-54-356-158Z" fill="#f3d3a6" />
      <path d="M466 712c36-34 150-40 210-14 80 34 186-16 280-4 106 12 192 34 188 74-6 54-176 80-342 78-190-2-362-44-336-134Z" fill="url(#strand-pool)" />
      <g stroke="#e9fffb" strokeWidth="6" strokeLinecap="round" opacity=".8" fill="none">
        <path d="M520 728q30-20 70-18M990 716q50 0 80 14M700 826q50 8 100 6" />
      </g>
      <path d="M140 720c40-30 150-30 180 4 24 40-20 76-94 76s-130-40-86-80Z" fill="#f3d3a6" />
      <path d="M158 728c30-20 124-20 146 4 18 28-18 54-78 54s-104-30-68-58Z" fill="url(#strand-pool)" />
      <path d="M1290 730c40-26 140-24 170 6 20 36-26 66-92 66s-120-40-78-72Z" fill="#f3d3a6" />
      <path d="M1308 738c30-18 116-16 136 6 14 26-22 46-76 46s-96-28-60-52Z" fill="url(#strand-pool)" />

      {[
        { Art: Octopus, x: 800, y: 752, scale: 3.3, turn: 0 },
        { Art: Crab, x: 590, y: 636, scale: 2.5, turn: -6 },
        { Art: Starfish, x: 1010, y: 650, scale: 2.2, turn: 14 },
        { Art: Anemone, x: 600, y: 776, scale: 1.9, turn: 0 },
        { Art: Anemone, x: 1040, y: 790, scale: 1.6, turn: 20 },
        { Art: Shrimp, x: 940, y: 800, scale: 1.4, turn: 0 },
        { Art: Starfish, x: 230, y: 754, scale: 1.5, turn: -10 },
        { Art: Crab, x: 1376, y: 706, scale: 1.8, turn: 6 },
      ].map(({ Art, x, y, scale, turn }) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}>
          <Art />
        </g>
      ))}
    </svg>
  );
}
