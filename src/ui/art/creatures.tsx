// Original character art: one bust per race, plus the monsters and special
// figures. Every drawing sits on a 64x64 canvas, is lit from the upper left,
// and carries a heavy ink outline so it still reads at token size on a phone.

import type { JSX } from 'react';
import type { RaceId } from '../../engine/data';
import type { FigureKind } from '../../engine/types';

const INK = '#1c1411';

/** Fill-only detail: no outline. */
function Flat({ d, fill, opacity }: { d: string; fill: string; opacity?: number }): JSX.Element {
  return <path d={d} fill={fill} stroke="none" opacity={opacity ?? 1} />;
}

function Line({ d, w = 2, color = INK }: { d: string; w?: number; color?: string }): JSX.Element {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

function Eye({
  x,
  y,
  r = 4,
  white = '#fff',
  dx = 0.6,
}: {
  x: number;
  y: number;
  r?: number;
  white?: string;
  dx?: number;
}): JSX.Element {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={white} strokeWidth={1.6} />
      <circle cx={x + dx} cy={y + 0.4} r={r * 0.48} fill={INK} stroke="none" />
    </>
  );
}

const RACE_ART: Record<RaceId, JSX.Element> = {
  cultists: (
    <>
      <path d="M32 5C16 9 8 28 7 61h50C56 28 48 9 32 5Z" fill="#7a2f58" />
      <Flat d="M34 7c11 6 19 24 21 53h-9C46 34 42 17 34 7Z" fill="#561d3e" />
      <path d="M32 14c-10 4-15 14-14 25 4 6 24 6 28 0 1-11-4-21-14-25Z" fill="#20131c" />
      <path
        d="M22 36c0 9-6 9-5 17 5 1 6-4 7-7 0 6-2 9 1 14 5 0 4-6 5-11 2 5 0 9 4 11 5-2 2-8 3-13 2 4 3 8 8 6 2-8-4-9-4-17-5 3-14 3-19 0Z"
        fill="#5fb878"
      />
      <Flat d="M36 38c2 5 4 8 6 14 3-7-2-9-2-15Z" fill="#3b8f5b" />
      <ellipse cx={26} cy={30} rx={4} ry={3} fill="#ffe25e" strokeWidth={1.4} />
      <ellipse cx={38} cy={30} rx={4} ry={3} fill="#ffe25e" strokeWidth={1.4} />
      <Line d="M22 25l7 2M42 25l-7 2" color="#8b4a6b" />
      <Line d="M32 7v5" color="#f0b53c" w={3} />
    </>
  ),
  drow: (
    <>
      <path d="M12 62c-4-18-3-38 6-48C25 6 42 5 48 15c8 12 8 30 4 47Z" fill="#e9e6f2" />
      <Flat d="M44 11c12 10 12 32 7 50h-7Z" fill="#bcb4d6" />
      <path d="M19 32 3 20c1 11 6 18 16 20ZM45 32l16-12c-1 11-6 18-16 20Z" fill="#55618f" />
      <path d="M18 24c0 18 4 30 14 34 10-4 14-16 14-34-4-7-24-7-28 0Z" fill="#6876ab" />
      <Flat d="M36 20c8 1 10 4 10 6-1 16-4 27-13 32 5-10 6-22 3-38Z" fill="#4d5a8b" />
      <path d="M32 9C22 9 16 17 17 30c7-2 12-7 15-13 3 6 8 11 15 13 1-13-5-21-15-21Z" fill="#fbf9ff" />
      <path d="M22 34c4-2 7-1 8 2-3 2-7 1-8-2ZM42 34c-4-2-7-1-8 2 3 2 7 1 8-2Z" fill="#ff6fb0" strokeWidth={1.5} />
      <Line d="M28 48c3 2 6 1 9-1" w={2.2} />
    </>
  ),
  flames: (
    <>
      <path
        d="M31 3c5 9 15 13 15 24 3-2 4-5 4-9 8 9 9 18 7 27-3 11-13 17-25 17S10 56 7 45c-3-12 3-19 8-26 1 5 2 8 5 9-2-12 8-15 11-25Z"
        fill="#f0522b"
      />
      <path
        d="M33 20c2 7 11 11 12 22 1 10-6 16-14 16s-14-6-13-15c1-7 6-9 8-14 1 3 2 5 4 6 1-5 0-10 3-15Z"
        fill="#ffb52e"
        stroke="none"
      />
      <Flat d="M32 38c5 4 8 8 7 13-1 4-4 6-8 6s-7-3-7-7c1-5 6-7 8-12Z" fill="#ffe98a" />
      <Eye x={24} y={40} r={4.6} />
      <Eye x={40} y={40} r={4.6} />
      <Line d="M18 33l9 3M46 33l-9 3" w={2.8} />
      <path d="M24 49c5 3 11 3 16 0-1 6-4 8-8 8s-7-2-8-8Z" fill="#7a1710" strokeWidth={1.8} />
    </>
  ),
  gnomes: (
    <>
      <path d="M10 60c-1-14 7-22 22-22s23 8 22 22Z" fill="#3c7fb1" />
      <path d="M14 31C18 16 25 8 36 2c0 7 10 14 14 29Z" fill="#d93a34" />
      <Flat d="M36 5c1 7 9 13 12 25H36c3-9 3-17 0-25Z" fill="#a62124" />
      <path d="M17 30h30v10c0 8-30 8-30 0Z" fill="#f2b98f" />
      <path d="M11 32c4-5 38-5 42 0-3 5-39 5-42 0Z" fill="#f7efe1" />
      <path d="M15 40c5 3 9 3 17 3s12 0 17-3c3 10-4 21-17 22C19 61 12 50 15 40Z" fill="#fbf6ea" />
      <Flat d="M46 42c2 9-4 17-13 19 6-6 8-11 8-18Z" fill="#d5cbb8" />
      <Eye x={25} y={37} r={2.9} />
      <Eye x={39} y={37} r={2.9} />
      <ellipse cx={32} cy={42} rx={5.4} ry={4.6} fill="#ea8f6b" />
    </>
  ),
  ironDwarves: (
    <>
      <path d="M8 61c0-11 4-18 9-22h30c5 4 9 11 9 22Z" fill="#7d4a2c" />
      <path d="M16 25h32v14H16Z" fill="#eeae84" />
      <path d="M12 33c4 1 7 4 11 5 6-2 12-2 18 0 4-1 7-4 11-5 3 14-5 28-20 29C17 61 9 47 12 33Z" fill="#e2762b" />
      <Flat d="M51 36c1 12-6 23-17 25 6-7 9-15 8-23 4 0 6-1 9-2Z" fill="#b3521c" />
      <Line d="M24 46c0 5 1 8 3 11M40 46c0 5-1 8-3 11M32 47v12" color="#9c4516" />
      <path d="M12 28C12 13 20 6 32 6s20 7 20 22c-6-4-34-4-40 0Z" fill="#aab6c2" />
      <Flat d="M36 7c10 2 15 9 15 19-4-2-8-2-12-3 1-6 0-11-3-16Z" fill="#76838f" />
      <path d="M28 6h8v26c-2 3-6 3-8 0Z" fill="#d8b04a" />
      <path d="M13 17C5 17 3 11 4 4c4 5 8 6 12 7ZM51 17c8 0 10-6 9-13-4 5-8 6-12 7Z" fill="#f4e9cf" />
      <Eye x={22} y={33} r={3} />
      <Eye x={42} y={33} r={3} />
    </>
  ),
  kraken: (
    <>
      <path
        d="M16 34C5 39 2 48 7 58c5-1 4-6 7-9 0 6 0 10 4 13 5-2 3-8 6-12 2 5 1 9 8 12 7-3 6-7 8-12 3 4 1 10 6 12 4-3 4-7 4-13 3 3 2 8 7 9 5-10 2-19-9-24Z"
        fill="#1f8f95"
      />
      <path d="M32 3C16 3 9 16 14 29c2 6 1 12 6 15 7 4 17 4 24 0 5-3 4-9 6-15C55 16 48 3 32 3Z" fill="#35b8b4" />
      <Flat d="M38 5c12 4 16 15 11 25-2 6-1 10-6 14-3 2-6 2-9 3 9-12 11-29 4-42Z" fill="#1f8f95" />
      <Flat d="M20 13c2-4 5-6 9-6-2 3-4 5-6 9Z" fill="#a4efe3" />
      <Eye x={23} y={32} r={5.6} white="#fff3b8" />
      <Eye x={41} y={32} r={5.6} white="#fff3b8" />
      <Line d="M16 25l11 3M48 25l-11 3" w={3} />
      <Line d="M29 43c2-2 4-2 6 0" />
      <g fill="#f7a8a0" stroke="none">
        <circle cx={10} cy={50} r={1.7} />
        <circle cx={54} cy={50} r={1.7} />
        <circle cx={20} cy={54} r={1.6} />
        <circle cx={44} cy={54} r={1.6} />
        <circle cx={32} cy={56} r={1.6} />
      </g>
    </>
  ),
  liches: (
    <>
      <path d="M4 61c2-13 8-19 16-21h24c8 2 14 8 16 21Z" fill="#3e2a63" />
      <path d="M14 45c-3 5-4 10-4 16h12ZM50 45c3 5 4 10 4 16H42Z" fill="#6a46a3" />
      <path d="M32 11c-13 0-19 8-18 20 0 6 3 8 6 10v9c4 5 20 5 24 0v-9c3-2 6-4 6-10 1-12-5-20-18-20Z" fill="#efe8d2" />
      <Flat d="M38 12c9 2 12 9 11 19 0 5-3 7-6 9v9c-2 2-5 3-8 3 5-11 7-26 3-40Z" fill="#c5b994" />
      <path d="M19 31c0-5 9-6 10-1 0 6-9 7-10 1ZM45 31c0-5-9-6-10-1 0 6 9 7 10 1Z" fill="#15281c" />
      <circle cx={24.5} cy={31} r={2.4} fill="#6dff8d" stroke="none" />
      <circle cx={39.5} cy={31} r={2.4} fill="#6dff8d" stroke="none" />
      <path d="M32 36l-3 5h6Z" fill={INK} strokeWidth={1} />
      <Line d="M25 45v7M29.5 46v7M34.5 46v7M39 45v7" />
      <path d="M13 18 11 3l10 7L32 1l11 9 10-7-2 15c-10-4-28-4-38 0Z" fill="#f3bd3a" />
      <circle cx={32} cy={11} r={2.6} fill="#d8374a" strokeWidth={1.2} />
    </>
  ),
  lizardmen: (
    <>
      <path d="M14 61c0-9 5-15 12-17h14c6 2 11 8 11 17Z" fill="#c78a3e" />
      <path d="M31 4l5 7 7-4 1 9 8-1-2 9 7 2-5 7-12-6-16-10Z" fill="#e8553c" />
      <path d="M45 21C40 9 24 8 17 18c-4 6-11 9-14 16-2 5 1 10 8 11 7 2 11 2 15 6 6 5 16 3 20-6 4-8 3-16-1-24Z" fill="#6bb543" />
      <Flat d="M45 22c4 8 4 16 1 23-4 8-13 11-19 7 11-4 17-15 18-30Z" fill="#43872c" />
      <path d="M4 38c7 2 14 1 22-2-3 8-9 9-15 9-5-1-7-4-7-7Z" fill="#f4e4a2" />
      <Line d="M4 37c8 3 16 1 24-4" w={2.4} />
      <Flat d="M9 39l2 4 2-4ZM16 39l2 4 2-5Z" fill="#fff" />
      <circle cx={8} cy={31} r={1.3} fill={INK} stroke="none" />
      <circle cx={26} cy={23} r={5.6} fill="#ffdf47" />
      <path d="M26 18.500c2 3 2 6 0 9-2-3-2-6 0-9Z" fill={INK} stroke="none" />
      <Line d="M38 29c2 1 2 3 1 5M43 33c1 2 1 4 0 5" color="#356e22" />
    </>
  ),
  mudmen: (
    <>
      <path
        d="M31 7c10-2 18 5 18 16 0 5 1 8 5 11 7 6 7 17 5 27H5c-3-10-1-20 5-26 4-4 3-8 4-13C15 13 21 8 31 7Z"
        fill="#9a6238"
      />
      <Flat d="M40 10c6 3 8 8 8 14 0 5 2 8 5 11 6 6 6 16 4 25H41c5-15 5-33-1-50Z" fill="#6f4121" />
      <Flat d="M20 17c2-4 5-6 9-6-1 4-4 5-6 9Z" fill="#cf9a68" />
      <Eye x={24} y={28} r={5.6} white="#ffe9a8" dx={1} />
      <Eye x={41} y={26} r={4.2} white="#ffe9a8" dx={1} />
      <path d="M20 41c7-4 18-4 25-1-1 9-6 12-12 12s-11-3-13-11Z" fill="#3a1e10" />
      <path d="M24 40v4M38 39v5" stroke="#9a6238" strokeWidth={4} strokeLinecap="round" />
      <path d="M11 45c-1 6 0 9 2 9s2-4 1-8M52 42c0 7 1 10 3 9s1-5 0-8" fill="#6f4121" strokeWidth={1.6} />
    </>
  ),
  mummies: (
    <>
      <path d="M6 61c1-11 8-17 16-18h20c8 1 15 7 16 18Z" fill="#cdbb8e" />
      <path d="M32 5C18 5 12 15 13 29c0 13 6 25 19 25s19-12 19-25C52 15 46 5 32 5Z" fill="#eadcb4" />
      <Flat d="M38 6c10 3 13 12 12 23 0 12-5 23-15 25 6-14 8-32 3-48Z" fill="#bda873" />
      <path d="M15 24c10-3 23-3 34 1l-1 10c-11 3-22 3-33 0Z" fill="#2b2018" />
      <Line d="M16 17c10 2 20 0 30-6M14 22c12-1 24 0 36 2M17 41c10-3 20-3 31 1M22 49c8-3 14-3 21-1" color="#8d7a4c" w={2.2} />
      <circle cx={24} cy={30} r={4} fill="#5cf0d2" strokeWidth={1.5} />
      <circle cx={24.5} cy={30} r={1.5} fill="#fff" stroke="none" />
      <path d="M33 23l14 12 2-6-8-7Z" fill="#eadcb4" strokeWidth={1.8} />
      <path d="M47 13c5 0 8 3 12 1-1 5-6 6-10 6Z" fill="#eadcb4" />
      <Line d="M10 56c8-4 14-5 22-4M54 56c-6-3-10-4-15-4" color="#8d7a4c" />
    </>
  ),
  ogres: (
    <>
      <path d="M3 61c1-13 9-19 18-20h22c9 1 17 7 18 20Z" fill="#8a5a33" />
      <path d="M13 28C5 23 3 28 5 33s6 6 9 4ZM51 28c8-5 10 0 8 5s-6 6-9 4Z" fill="#d98a6a" />
      <path d="M32 6c-11 0-17 7-18 19-1 7-4 12-3 19 2 9 11 14 21 14s19-5 21-14c1-7-2-12-3-19C49 13 43 6 32 6Z" fill="#eda483" />
      <Flat d="M40 8c6 3 9 9 9 18 1 7 4 11 3 18-2 8-9 13-18 14 10-13 12-34 6-50Z" fill="#c36f55" />
      <path d="M30 8c-3-6 2-8 5-5 3-3 6 1 2 5Z" fill="#33211c" />
      <Eye x={25} y={26} r={3} />
      <Eye x={39} y={26} r={3} />
      <path d="M17 22c5-3 9-1 15 1 6-2 10-4 15-1l-1 4c-5-2-10 0-14 0s-9-2-14 0Z" fill="#7a3f30" strokeWidth={1.4} />
      <ellipse cx={32} cy={33} rx={5.5} ry={4} fill="#d98a6a" />
      <path d="M17 43c8-4 22-4 30 0-2 7-8 9-15 9s-13-2-15-9Z" fill="#4a1b18" />
      <path d="M19 45l2-10 4 8ZM45 45l-2-10-4 8Z" fill="#fff6dc" strokeWidth={1.7} />
    </>
  ),
  shadowMimes: (
    <>
      <path d="M32 3C15 5 7 25 5 61h54C57 25 49 5 32 3Z" fill="#33394c" />
      <Flat d="M37 5c12 6 18 26 20 55H44c2-22 0-42-7-55Z" fill="#1f2433" />
      <path d="M32 12c-11 0-15 8-14 20 1 13 6 21 14 21s13-8 14-21c1-12-3-20-14-20Z" fill="#f6f3ee" />
      <Flat d="M37 13c7 2 9 9 8 19-1 11-5 19-11 21 5-12 6-27 3-40Z" fill="#c9c6cf" />
      <path d="M20 29c3-4 8-4 10 0-3 3-7 3-10 0ZM44 29c-3-4-8-4-10 0 3 3 7 3 10 0Z" fill={INK} />
      <Line d="M25 21v4M39 21v4" w={3} />
      <Flat d="M25 33l-3 9c0 4 6 4 6 0Z" fill="#3f9be0" />
      <path d="M27 45c3-2 7-2 10 0-1 3-3 4-5 4s-4-1-5-4Z" fill="#d6384a" strokeWidth={1.5} />
      <path d="M22 55h20l-4 6H26Z" fill="#f6f3ee" />
      <Line d="M28 56v5M32 56v5M36 56v5" />
    </>
  ),
  shrooms: (
    <>
      <path d="M20 32c-1 11-5 20-3 27 7 4 23 4 30 0 2-7-2-16-3-27Z" fill="#f7e6c4" />
      <Flat d="M38 33c1 11 4 20 1 28 4 0 6-1 8-2 1-7-3-16-3-26Z" fill="#d1b483" />
      <path d="M32 4C15 4 4 16 4 28c0 7 12 9 28 9s28-2 28-9C60 16 49 4 32 4Z" fill="#dc3b33" />
      <Flat d="M39 5c13 3 20 13 20 23 0 5-7 7-17 8 6-11 4-23-3-31Z" fill="#a62225" />
      <g fill="#fff4dc" strokeWidth={1.5}>
        <ellipse cx={20} cy={16} rx={5.5} ry={4.5} />
        <ellipse cx={37} cy={12} rx={4.5} ry={3.5} />
        <ellipse cx={49} cy={24} rx={5} ry={4} />
        <ellipse cx={31} cy={26} rx={4} ry={3} />
        <ellipse cx={11} cy={28} rx={3.5} ry={3} />
      </g>
      <Eye x={26} y={44} r={3.8} />
      <Eye x={38} y={44} r={3.8} />
      <Line d="M27 52c3 3 7 3 10 0" w={2.4} />
    </>
  ),
  spiderines: (
    <>
      <Line d="M20 40C10 34 6 26 4 14M44 40c10-6 14-14 16-26M18 48C10 46 5 48 2 56M46 48c8-2 13 0 16 8" w={6.5} />
      <Line d="M20 40C10 34 6 26 4 14M44 40c10-6 14-14 16-26M18 48C10 46 5 48 2 56M46 48c8-2 13 0 16 8" w={3} color="#a34fc0" />
      <path d="M32 9c-13 0-19 10-19 23 0 14 7 25 19 25s19-11 19-25c0-13-6-23-19-23Z" fill="#8d3aad" />
      <Flat d="M38 10c9 3 12 12 12 22 0 13-6 23-15 25 7-14 8-33 3-47Z" fill="#632280" />
      <circle cx={24} cy={32} r={5.5} fill="#ffd84a" />
      <circle cx={40} cy={32} r={5.5} fill="#ffd84a" />
      <circle cx={24.8} cy={32.5} r={2.5} fill={INK} stroke="none" />
      <circle cx={39.2} cy={32.5} r={2.5} fill={INK} stroke="none" />
      <g fill="#ffd84a" strokeWidth={1.5}>
        <circle cx={28} cy={22} r={2.8} />
        <circle cx={36} cy={22} r={2.8} />
        <circle cx={20} cy={23} r={2} />
        <circle cx={44} cy={23} r={2} />
      </g>
      <path d="M26 43c4 2 8 2 12 0l-2 10-4-5-4 5Z" fill="#fff6dc" strokeWidth={1.8} />
    </>
  ),
  willOWisps: (
    <>
      <path
        d="M34 3c-2 7 12 11 17 23 7 17-3 35-19 35S5 45 12 28c2-5 5-8 8-10 0 3 1 5 3 6 0-10 3-17 11-21Z"
        fill="#4cc4f0"
      />
      <Flat d="M34 18c4 6 10 9 11 19 1 11-5 18-13 18s-14-7-13-16c1-6 4-8 7-10 0 3 1 4 3 5 0-6 1-11 5-16Z" fill="#c4f3ff" />
      <Flat d="M32 36c5 3 7 7 6 11-1 4-3 5-6 5s-6-2-6-6c0-4 5-6 6-10Z" fill="#fff" />
      <ellipse cx={25} cy={37} rx={3.5} ry={5} fill={INK} stroke="none" />
      <ellipse cx={39} cy={37} rx={3.5} ry={5} fill={INK} stroke="none" />
      <circle cx={24} cy={35} r={1.3} fill="#fff" stroke="none" />
      <circle cx={38} cy={35} r={1.3} fill="#fff" stroke="none" />
      <ellipse cx={32} cy={47} rx={2.5} ry={3} fill={INK} stroke="none" />
      <path d="M9 12l2 4 4 1-4 2-2 4-1-4-4-2 4-1ZM54 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#c4f3ff" strokeWidth={1.3} />
    </>
  ),
};

const MONSTER = (
  <>
    <path d="M17 20C9 18 7 11 9 4c4 5 9 7 15 9ZM47 20c8-2 10-9 8-16-4 5-9 7-15 9Z" fill="#f4e4b8" />
    <path d="M32 10c-15 0-23 11-23 27 0 14 8 23 23 23s23-9 23-23c0-16-8-27-23-27Z" fill="#7c8b3f" />
    <Flat d="M39 11c11 4 15 14 15 26 0 13-7 21-19 23 9-15 11-34 4-49Z" fill="#556128" />
    <circle cx={32} cy={28} r={10} fill="#fff3cf" />
    <circle cx={33} cy={29} r={5} fill="#d6362f" strokeWidth={1.5} />
    <circle cx={33} cy={29} r={2} fill={INK} stroke="none" />
    <path d="M16 43c9 4 23 4 32 0-2 10-8 13-16 13s-14-3-16-13Z" fill="#33130f" />
    <Flat d="M20 45l3 6 3-5ZM29 46l3 6 3-6ZM38 46l3 5 3-6Z" fill="#fff6dc" />
  </>
);

const FIGURE_ART: Record<FigureKind, JSX.Element> = {
  balrog: (
    <>
      <path d="M16 22C4 20 2 11 5 2c5 7 12 8 19 11ZM48 22c12-2 14-11 11-20-5 7-12 8-19 11Z" fill="#2d2020" />
      <path d="M32 9c-13 0-19 9-20 22-1 8 4 12 6 17 3 8 8 13 14 13s11-5 14-13c2-5 7-9 6-17C51 18 45 9 32 9Z" fill="#c9281f" />
      <Flat d="M39 10c8 4 11 12 12 21 1 7-4 11-6 16-3 8-6 12-11 13 8-15 11-34 5-50Z" fill="#8a1213" />
      <path d="M18 27l12 6c-3 5-11 3-12-6ZM46 27l-12 6c3 5 11 3 12-6Z" fill="#ffe14a" />
      <path d="M21 43c7-3 15-3 22 0-2 8-6 11-11 11s-9-3-11-11Z" fill="#ffb52e" />
      <Flat d="M23 43l3 6 3-7ZM35 42l3 7 3-6Z" fill="#fff6dc" />
    </>
  ),
  greatAncient: (
    <>
      <path d="M14 26C4 18 3 32 1 44c7-3 9-3 12-1ZM50 26c10-8 11 6 13 18-7-3-9-3-12-1Z" fill="#2c6b4a" />
      <path d="M32 4C18 4 11 14 13 28c1 9 5 13 5 13h28s4-4 5-13C53 14 46 4 32 4Z" fill="#4fae72" />
      <Flat d="M38 5c11 3 14 13 12 23-1 7-4 12-4 12H36c6-11 7-24 2-35Z" fill="#2f8053" />
      <path d="M17 36c-4 8-4 16 1 23 4-3 3-8 5-12 0 6 0 11 4 15 4-4 2-9 5-14 3 5 1 10 5 14 4-4 4-9 4-15 2 4 1 9 5 12 5-7 5-15 1-23Z" fill="#4fae72" />
      <path d="M19 25c5-3 9-1 11 4-5 3-10 1-11-4ZM45 25c-5-3-9-1-11 4 5 3 10 1 11-4Z" fill="#ff5a47" />
    </>
  ),
  queen: (
    <>
      <path d="M6 61c2-13 10-18 18-19h16c8 1 16 6 18 19Z" fill="#c22d56" />
      <path d="M32 13c-14 0-19 10-18 22 0 9-3 13-3 18 5 3 37 3 42 0 0-5-3-9-3-18 1-12-4-22-18-22Z" fill="#8c3b1f" />
      <path d="M32 19c-9 0-12 7-12 15 0 10 5 17 12 17s12-7 12-17c0-8-3-15-12-15Z" fill="#fbd0a8" />
      <Eye x={27} y={34} r={2.6} />
      <Eye x={37} y={34} r={2.6} />
      <path d="M28 43c3 2 5 2 8 0-1 3-2 4-4 4s-3-1-4-4Z" fill="#c22d56" strokeWidth={1.2} />
      <path d="M15 21 11 4l12 8 9-10 9 10 12-8-4 17c-10-4-24-4-34 0Z" fill="#ffc93c" />
      <circle cx={32} cy={13} r={2.8} fill="#3fa9f5" strokeWidth={1.2} />
    </>
  ),
  ghost: (
    <>
      <path d="M32 4C17 4 11 16 11 30v29l8-6 6 7 7-7 7 7 6-7 8 6V30C53 16 47 4 32 4Z" fill="#eef7ff" />
      <Flat d="M39 6c10 4 13 14 13 24v27l-7-5-5 6c4-17 5-36-1-52Z" fill="#b5cbe0" />
      <ellipse cx={25} cy={27} rx={4} ry={5.5} fill={INK} stroke="none" />
      <ellipse cx={39} cy={27} rx={4} ry={5.5} fill={INK} stroke="none" />
      <ellipse cx={32} cy={40} rx={4.5} ry={6} fill={INK} stroke="none" />
    </>
  ),
  volcano: (
    <>
      <path d="M22 18c-6-3-4-12 3-11 1-6 13-6 14 0 8-2 10 8 4 11Z" fill="#8f8a8a" />
      <path d="M3 60C13 48 18 33 21 20c6 4 16 4 22 0 3 13 8 28 18 40Z" fill="#6b4a44" />
      <Flat d="M42 22c3 13 8 26 17 37H40c4-12 4-24 2-37Z" fill="#4a302e" />
      <path d="M21 20c6-4 16-4 22 0 0 5-2 8-2 14s-4 6-5 1-3-4-4 5-6 8-6-1-4-10-5-19Z" fill="#ff7a26" />
      <Flat d="M25 21c4-2 10-2 14 0-1 4-3 4-5 7-2 4-3 0-5 0s-3-3-4-7Z" fill="#ffdc57" />
    </>
  ),
};

export type CreatureId = `race-${RaceId}` | 'monster' | `figure-${FigureKind}`;

/** Bare drawing for nesting inside another SVG (64x64 units). */
export function CreatureArt({ id }: { id: CreatureId }): JSX.Element {
  let art: JSX.Element;
  if (id === 'monster') art = MONSTER;
  else if (id.startsWith('race-')) art = RACE_ART[id.slice(5) as RaceId];
  else art = FIGURE_ART[id.slice(7) as FigureKind];
  return (
    <g stroke={INK} strokeWidth={2.6} strokeLinejoin="round">
      {art}
    </g>
  );
}

/** Stand-alone portrait for panels, cards and help pages. */
export function Creature({ id, className }: { id: CreatureId; className?: string }): JSX.Element {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className ? `creature ${className}` : 'creature'}
      aria-hidden="true"
      focusable="false"
    >
      <CreatureArt id={id} />
    </svg>
  );
}
