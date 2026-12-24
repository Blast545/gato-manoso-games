// The Ticking Post on the main page: the sorting room at night, and one parcel
// too many. Drawn wide; the page crops its sides, so what matters is in the middle.

import type { JSX } from 'react';
import './cover.css';
import { gearPath } from './ui/art/gear';

function Parcel({ x, y, w, h, tone, string = '#a8322b' }: { x: number; y: number; w: number; h: number; tone: string; string?: string }): JSX.Element {
  return (
    <g transform={`translate(${x} ${y - h})`}>
      <path d={`M0 0H${w}V${h}H0Z`} fill={tone} />
      <path d={`M${w * 0.8} 0H${w}V${h}H${w * 0.8}Z`} fill="#1a1020" opacity=".18" />
      <path d={`M0 ${h * 0.44}H${w}M${w * 0.36} 0V${h}`} stroke={string} strokeWidth="7" />
      <path d={`M${w * 0.52} ${h * 0.58}h${w * 0.34}v${h * 0.28}h${-w * 0.34}Z`} fill="#f7ecd2" />
      <path d={`M${w * 0.56} ${h * 0.67}h${w * 0.2}M${w * 0.56} ${h * 0.76}h${w * 0.26}`} stroke="#4a5b78" strokeWidth="4" />
    </g>
  );
}

function Gear({ x, y, r, teeth, fill }: { x: number; y: number; r: number; teeth: number; fill: string }): JSX.Element {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={gearPath(teeth, r, r * 0.8)} fill={fill} />
      <circle r={r * 0.5} fill="#1a1428" opacity=".35" />
      <circle r={r * 0.2} fill={fill} />
    </g>
  );
}

export function Cover(): JSX.Element {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="post-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16263d" />
          <stop offset="1" stopColor="#2c4563" />
        </linearGradient>
        <radialGradient id="post-glow">
          <stop offset="0" stopColor="#ffdf8e" stopOpacity=".95" />
          <stop offset=".45" stopColor="#ff9c55" stopOpacity=".4" />
          <stop offset="1" stopColor="#ff9c55" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="post-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1428" />
          <stop offset="1" stopColor="#4a6f93" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#post-wall)" />

      {/* the round window, with the town clock's moon */}
      <circle cx="800" cy="330" r="236" fill="#0e1a2c" />
      <circle cx="800" cy="330" r="214" fill="url(#post-sky)" />
      <circle cx="944" cy="372" r="46" fill="#ffeec2" />
      <circle cx="962" cy="358" r="42" fill="#1c3352" />
      <g fill="#ffeec2">
        <circle cx="690" cy="230" r="4" /><circle cx="742" cy="182" r="3" /><circle cx="650" cy="318" r="3" />
        <circle cx="790" cy="246" r="3" /><circle cx="880" cy="300" r="4" />
      </g>
      <path d="M600 420l40-34 36 30v-46l30-28 30 28v40l52-40 50 40v-70l26-40 26 40v66l44-34 60 46 12 16c-30 66-110 106-206 106s-172-44-200-120Z" fill="#101d31" />
      <path d="M800 116v428M586 330h428" stroke="#0e1a2c" strokeWidth="14" />

      {/* pigeonholes, left and right */}
      {[60, 1100].map((left) => (
        <g key={left} transform={`translate(${left} 110)`}>
          <path d="M-16-16h472v500H-16Z" fill="#6d4430" />
          {Array.from({ length: 20 }, (_, i) => {
            const [cx, cy] = [(i % 5) * 88, Math.floor(i / 5) * 118];
            const full = (i * 7 + left) % 5;
            return (
              <g key={i} transform={`translate(${cx} ${cy})`}>
                <path d="M0 0h80v104H0Z" fill="#23182a" />
                {full > 0 && <path d={`M10 104V${64 - full * 5}l24-6v${46 + full * 5}Z`} fill="#f2e3c3" />}
                {full > 1 && <path d="M38 104V46h14v58Z" fill="#c9d6e2" />}
                {full > 2 && <path d="M56 104l6-52 14 4-4 48Z" fill="#e7a07d" />}
              </g>
            );
          })}
        </g>
      ))}

      {/* the table */}
      <path d="M0 700h1600v200H0Z" fill="#7a4a30" />
      <path d="M0 700h1600v16H0Z" fill="#b57646" />
      <path d="M0 768h1600M0 832h1600" stroke="#5c3524" strokeWidth="5" />

      <Parcel x={300} y={704} w={220} h={130} tone="#b98654" />
      <Parcel x={340} y={574} w={150} h={96} tone="#cda06a" string="#2f5f8a" />
      <Parcel x={1090} y={704} w={240} h={150} tone="#a97648" string="#2f5f8a" />
      <Parcel x={1130} y={554} w={130} h={88} tone="#d3a872" />

      {/* the one that ticks */}
      <circle cx="800" cy="560" r="330" fill="url(#post-glow)" />
      <Gear x={672} y={470} r={62} teeth={12} fill="#d9a441" />
      <Gear x={930} y={462} r={74} teeth={14} fill="#c9703f" />
      <Gear x={800} y={418} r={54} teeth={10} fill="#5fa8a0" />
      <Gear x={740} y={380} r={24} teeth={8} fill="#f0dcae" />
      <path d="M590 500l-70-62 66-24 84 60ZM1010 500l70-62-66-24-84 60Z" fill="#a97546" />
      <path d="M590 500h420v216H590Z" fill="#d0a066" />
      <path d="M590 500h420v20H590Z" fill="#8a5a35" />
      <path d="M930 520h80v196h-80Z" fill="#2a1626" opacity=".16" />
      <g>
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${590 + i * 30} 716l12-20h18l-12 20Z`} fill={i % 2 ? '#c43c30' : '#2f5f8a'} />
        ))}
      </g>
      <circle cx="800" cy="606" r="78" fill="#2a1a22" />
      <circle cx="800" cy="606" r="68" fill="#fdf3da" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M800 546v12" stroke="#2a1a22" strokeWidth={i % 3 ? 4 : 8} transform={`rotate(${i * 30} 800 606)`} />
      ))}
      <path d="M800 606l-17-36" stroke="#2a1a22" strokeWidth="10" strokeLinecap="round" />
      <path d="M800 606l-12-50" stroke="#c43c30" strokeWidth="6" strokeLinecap="round" />
      <circle cx="800" cy="606" r="8" fill="#2a1a22" />

      {/* a lamp, twine and a stamp on the table */}
      <g transform="translate(1000 760)">
        <ellipse cx="60" cy="50" rx="66" ry="20" fill="#3a2018" opacity=".4" />
        <path d="M6 0h108v46H6Z" fill="#e6c98f" />
        <path d="M6 10h108M6 22h108M6 34h108" stroke="#b98f52" strokeWidth="5" />
        <path d="M-6-8h132v12H-6ZM-6 42h132v12H-6Z" fill="#6d4430" />
      </g>
      <g transform="translate(500 740)">
        <path d="M0 60h110v18H0Z" fill="#2a1a22" />
        <path d="M14 34h82l8 26H6Z" fill="#8a2a26" />
        <path d="M44 34c6-14 0-22-4-36a16 16 0 0 1 32 0c-4 14-10 22-4 36Z" fill="#c79a5b" />
      </g>
    </svg>
  );
}

export function CoverTitle(): JSX.Element {
  return (
    <span className="tickingpost-title">
      <span>The</span> Ticking Post
    </span>
  );
}
