// Brass: Birmingham on the main page: works and kilns along a canal at dusk.
// Drawn wide; the page crops its sides, so what matters stays in the middle.

import type { JSX } from 'react';
import './cover.css';

/** A tapering chimney with a stone cap, standing on `base`. */
function Chimney({ x, top, base, w }: { x: number; top: number; base: number; w: number }): JSX.Element {
  return (
    <>
      <path d={`M${x - w * 0.36} ${top}h${w * 0.72}L${x + w / 2} ${base}h${-w}Z`} />
      <path d={`M${x - w * 0.52} ${top - 6}h${w * 1.04}v16h${-w * 1.04}Z`} />
    </>
  );
}

function Smoke({ x, y, s, flip }: { x: number; y: number; s: number; flip?: boolean }): JSX.Element {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}
      d="M-9 0C-16-34-44-44-36-78c-30-16-18-58 14-58 2-34 50-46 70-18 26-20 66-2 60 30 32 2 40 44 10 56-14 24-46 20-56 2-22 14-46 4-50-14C2-60 12-26 9 0Z"
    />
  );
}

function Windows({
  x,
  y,
  cols,
  rows,
  dark = [],
}: {
  x: number;
  y: number;
  cols: number;
  rows: number;
  /** Panes where nobody is working. */
  dark?: number[];
}): JSX.Element {
  return (
    <>
      {Array.from({ length: cols * rows }, (_, i) => {
        const left = x + (i % cols) * 36;
        const top = y + Math.floor(i / cols) * 50;
        return (
          <path
            key={i}
            d={`M${left} ${top + 32}v-22a10 10 0 0 1 20 0v22Z`}
            fill={dark.includes(i) ? '#3a2a2b' : '#ffc861'}
          />
        );
      })}
    </>
  );
}

function Kiln({ x, y, s }: { x: number; y: number; s: number }): JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-70 0c-8-70 6-120 34-160 12-18 14-34 14-54h44c0 20 2 36 14 54C64-120 78-70 70 0Z"
        fill="#8a4630"
      />
      <path d="M22-214h-10c2 60 30 90 34 214h24C78-70 64-120 36-160 24-178 22-194 22-214Z" fill="#6b3329" />
      <path d="M-28-220h56v14h-56Z" fill="#c07a4a" />
      <path d="M-66-52H67M-59-100H60" stroke="#4d2422" strokeWidth={6} />
      <path d="M-20 0v-28a20 20 0 0 1 40 0V0Z" fill="#ffb545" />
    </g>
  );
}

export function Cover(): JSX.Element {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="brass-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12343b" />
          <stop offset="0.4" stopColor="#3f6f69" />
          <stop offset="0.62" stopColor="#e0a052" />
          <stop offset="0.72" stopColor="#ffd98a" />
        </linearGradient>
        <linearGradient id="brass-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9964b" />
          <stop offset="0.4" stopColor="#41625c" />
          <stop offset="1" stopColor="#0f2529" />
        </linearGradient>
      </defs>
      <rect width={1600} height={900} fill="url(#brass-sky)" />
      <circle cx={860} cy={500} r={92} fill="#fff0bd" />

      {/* the far town */}
      <g fill="#8c7a58">
        <Chimney x={470} top={360} base={600} w={34} />
        <Chimney x={700} top={400} base={600} w={28} />
        <Chimney x={1000} top={380} base={600} w={30} />
        <Chimney x={1130} top={340} base={600} w={34} />
        <path d="M0 600v-70l60-30 60 30 70-34 70 34h90l50-40 50 40h140l60-34 60 34h130l70-40 70 40h120l50-34 60 34h140l60-36 60 36h110l70-30v100Z" />
      </g>
      <g fill="#cfa565" opacity={0.75}>
        <Smoke x={470} y={352} s={0.8} />
        <Smoke x={1130} y={332} s={0.9} />
      </g>

      {/* the works */}
      <g fill="#4a2a2a">
        <Chimney x={560} top={215} base={640} w={54} />
        <Chimney x={1240} top={250} base={640} w={50} />
        <Chimney x={330} top={270} base={640} w={48} />
      </g>
      <g fill="#24474a">
        <Smoke x={560} y={206} s={1.35} />
        <Smoke x={1240} y={240} s={1.15} />
        <Smoke x={330} y={262} s={1.1} flip />
      </g>
      <path
        d="M240 660V500l70-46v46l70-46v46l70-46v46l70-46v46l70-46v46h60v160ZM0 660V540h240v120Z"
        fill="#7a3d30"
      />
      <path d="M590 454v46h60v160h-34V500Z" fill="#5c2c28" />
      <Windows x={262} y={530} cols={10} rows={2} dark={[2, 7, 11, 16]} />
      <path d="M1090 660V470l130-64 130 64h250v190Z" fill="#693430" />
      <path d="M1076 474l144-72 144 72-8 14-136-66-136 66Z" fill="#c07a4a" />
      <circle cx={1220} cy={474} r={26} fill="#ffe2a0" stroke="#3b2022" strokeWidth={7} />
      <path d="M1220 458v16l11 8" stroke="#3b2022" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Windows x={1116} y={530} cols={12} rows={2} dark={[1, 5, 13, 18, 22]} />
      <Kiln x={760} y={662} s={1.05} />
      <Kiln x={940} y={662} s={0.86} />

      {/* the canal */}
      <rect y={656} width={1600} height={244} fill="url(#brass-water)" />
      <path d="M0 650h1600v22H0Z" fill="#2c2024" />
      <path
        d="M610 704h250M700 728h190M930 712h120M300 716h140M1160 730h180M760 850h200M420 860h120M1100 866h160"
        stroke="#ffd98a"
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.55}
      />

      {/* a narrowboat with barrels and coal */}
      <g>
        <path d="M470 770h660c-10 44-34 62-70 62H540c-40 0-62-22-70-62Z" fill="#1c2f33" />
        <path d="M462 758h676v18H462Z" fill="#d9a441" />
        <path d="M900 758v-72h170v72Z" fill="#a63a2b" />
        <path d="M888 676h194v14H888Z" fill="#d9a441" />
        <path d="M926 742v-30h36v30ZM1000 742v-30h36v30Z" fill="#ffd98a" />
        <path d="M1040 676v-34h18v34Z" fill="#1c2f33" />
        <path d="M690 758c10-34 36-30 48-46 20-10 34 6 52 2 30 8 46 20 58 44Z" fill="#14181c" />
        <path d="m738 722 16-6 10 12M786 736l18-8 8 14" stroke="#51616a" strokeWidth={5} fill="none" />
        {[528, 588, 648].map((x) => (
          <g key={x}>
            <path d={`M${x - 24} 758c-8-20-8-42 0-62h48c8 20 8 42 0 62Z`} fill="#a8672f" />
            <path d={`M${x - 28} 712h56M${x - 28} 742h56`} stroke="#ffd891" strokeWidth={6} />
          </g>
        ))}
      </g>
      <path d="M0 900v-34c200-18 420 8 700-4s600-14 900 6v32Z" fill="#0d1a1d" />
    </svg>
  );
}

export function CoverTitle(): JSX.Element {
  return (
    <span className="brass-title">
      Brass <span>Birmingham</span>
    </span>
  );
}
