// Portraits of the night crew, drawn for this game, each on a postage stamp.

import type { JSX, ReactNode } from 'react';
import type { ToolId } from '../../engine/data';

interface Look {
  paper: string;
  skin: string;
  shade: string;
  coat: string;
  /** Drawn behind and in front of the head. */
  back?: ReactNode;
  front: ReactNode;
  brows: string;
  mouth: string;
}

const LOOKS: Record<ToolId, Look> = {
  // Tomasa: broad, grey bun, half-moon glasses.
  scale: {
    paper: '#8fc1b5', skin: '#c98d62', shade: '#a96f49', coat: '#7a2f45', brows: '#d9d5cf',
    mouth: 'M42 71q8 5 16 0',
    back: <path d="M50 10a13 13 0 0 1 13 14H37a13 13 0 0 1 13-14Z" fill="#c9c4bd" />,
    front: (
      <>
        <path d="M25 52c-3-24 10-34 25-34s28 10 25 34c-5-12-12-19-25-20-13 1-20 8-25 20Z" fill="#e2ded8" />
        <path d="M32 55h15a7.5 7 0 0 1-15 0ZM53 55h15a7.5 7 0 0 1-15 0Z" fill="#fff" fillOpacity=".55" stroke="#4a2a2a" strokeWidth="2" />
        <path d="M47 56h6" stroke="#4a2a2a" strokeWidth="2" />
        <path d="M38 88l12 9 12-9 4 7-16 9-16-9Z" fill="#f4e7cf" />
      </>
    ),
  },
  // Anselm: bald, long white moustache.
  fork: {
    paper: '#e0b354', skin: '#f0c39c', shade: '#d49d74', coat: '#2f5561', brows: '#fff7ea',
    mouth: 'M44 74q6 3 12 0',
    front: (
      <>
        <path d="M24 56c-5-10-2-18 3-22l3 20ZM76 56c5-10 2-18-3-22l-3 20Z" fill="#fff7ea" />
        <path d="M50 63c-6-5-18-2-26 10 9 3 20 2 26-5 6 7 17 8 26 5-8-12-20-15-26-10Z" fill="#fff7ea" />
        <circle cx="62" cy="51" r="8" fill="#fff" fillOpacity=".3" stroke="#8a5a1d" strokeWidth="2.4" />
        <path d="M70 53c5 10 4 24 1 36" stroke="#8a5a1d" strokeWidth="1.8" fill="none" />
        <path d="M42 90h16l-4 8 4 14H42l4-14Z" fill="#b8382f" />
      </>
    ),
  },
  // Petra: black bob, red postmistress cap.
  stamp: {
    paper: '#f2a58e', skin: '#f3cfb0', shade: '#d9a683', coat: '#24395c', brows: '#1d1a26',
    mouth: 'M42 70q8 7 16 1',
    back: <path d="M22 84c-4-30-2-58 28-58s32 28 28 58c-16 6-40 6-56 0Z" fill="#1d1a26" />,
    front: (
      <>
        <path d="M27 54c0-14 8-20 23-20s23 6 23 20c-8-10-34-14-46 0Z" fill="#1d1a26" />
        <path d="M24 34c0-18 12-24 26-24s26 6 26 24c-16-6-36-6-52 0Z" fill="#c43c30" />
        <path d="M22 36c16-8 40-8 56 0-2 5-54 5-56 0Z" fill="#7f1f1c" />
        <path d="M44 18h12v8l-6 4-6-4Z" fill="#ffd98a" />
        <path d="M38 88l12 10 12-10 3 5-15 14-15-14Z" fill="#fff" />
      </>
    ),
  },
  // Rufo: red beard, flat cap, pencil behind the ear.
  twine: {
    paper: '#a9b7d9', skin: '#efb893', shade: '#cf8f69', coat: '#55693b', brows: '#a84a1f',
    mouth: 'M44 73q6 4 12 0',
    front: (
      <>
        <path d="M26 54c0 34 12 44 24 44s24-10 24-44c-4 9-10 11-15 10-6-2-12-2-18 0-5 1-11-1-15-10Z" fill="#c75f2a" />
        <path d="M43 72q7 6 14 0" stroke="#7a2f12" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M22 38c0-16 14-24 30-24s28 8 26 22c-18-5-38-5-56 2Z" fill="#5b4a3f" />
        <path d="M20 40c12-7 30-9 46-6l2 5c-16-3-32-1-46 5Z" fill="#3b2f29" />
        <path d="m74 40 14-13 4 4-14 13Z" fill="#ffd23f" />
        <path d="m88 27 6-3-2 7Z" fill="#2a1a14" />
      </>
    ),
  },
  // Nadia: dark curls, driving goggles, scarf.
  oil: {
    paper: '#f3d58a', skin: '#8a5a3c', shade: '#6b4129', coat: '#8c4a24', brows: '#22130f',
    mouth: 'M41 69q9 9 18 0',
    back: (
      <g fill="#22130f">
        <circle cx="26" cy="48" r="13" /><circle cx="74" cy="48" r="13" /><circle cx="24" cy="66" r="11" />
        <circle cx="76" cy="66" r="11" /><circle cx="35" cy="28" r="14" /><circle cx="65" cy="28" r="14" />
        <circle cx="50" cy="22" r="14" />
      </g>
    ),
    front: (
      <>
        <path d="M27 46c2-10 10-15 23-15s21 5 23 15c-14-6-32-6-46 0Z" fill="#22130f" />
        <path d="M24 34h52v7H24Z" fill="#5a3220" />
        <circle cx="38" cy="35" r="10" fill="#9fdbe0" stroke="#d9a441" strokeWidth="3" />
        <circle cx="62" cy="35" r="10" fill="#9fdbe0" stroke="#d9a441" strokeWidth="3" />
        <path d="m33 38 7-8M57 38l7-8" stroke="#fff" strokeWidth="2.4" />
        <path d="M30 86c12 8 28 8 40 0l4 10c-14 9-34 9-48 0Z" fill="#e8563f" />
        <path d="M62 94l12 4-4 20-12-4Z" fill="#c43c30" />
      </>
    ),
  },
  // Casimir: long face, stubble, watchman's hat, sleepy.
  coffee: {
    paper: '#7f9fb5', skin: '#e3b48e', shade: '#bd8a66', coat: '#1f2a3c', brows: '#3a2a22',
    mouth: 'M43 73h14',
    front: (
      <>
        <path d="M28 60c2 22 12 30 22 30s20-8 22-30c-6 8-34 8-44 0Z" fill="#6b5a50" opacity=".4" />
        <path d="M30 51h15v4H30ZM55 51h15v4H55Z" fill="#e3b48e" />
        <path d="M31 62q6 3 12 0M57 62q6 3 12 0" stroke="#a87858" strokeWidth="2" fill="none" />
        <path d="M27 36V16c14-6 32-6 46 0v20Z" fill="#22334d" />
        <path d="M27 30h46v7H27Z" fill="#ffca45" />
        <path d="M18 38c18-6 46-6 64 0-4 6-60 6-64 0Z" fill="#131d2e" />
        <path d="M34 86h32l4 8H30Z" fill="#31435f" />
      </>
    ),
  },
};

export function Portrait({ tool, className }: { tool: ToolId; className?: string }): JSX.Element {
  const l = LOOKS[tool];
  return (
    <svg viewBox="0 0 100 112" className={className} aria-hidden="true">
      <rect width="100" height="112" fill={l.paper} />
      <circle cx="50" cy="52" r="42" fill="#fff" opacity=".18" />
      {l.back}
      <path d="M8 112c2-20 18-26 42-26s40 6 42 26Z" fill={l.coat} />
      <path d="M41 74h18v16c-5 6-13 6-18 0Z" fill={l.shade} />
      <circle cx="26" cy="56" r="6" fill={l.shade} />
      <circle cx="74" cy="56" r="6" fill={l.shade} />
      <path d="M26 48c0-18 10-26 24-26s24 8 24 26c0 22-10 36-24 36S26 70 26 48Z" fill={l.skin} />
      <circle cx="39.500" cy="54" r="3" fill="#1c1210" />
      <circle cx="60.500" cy="54" r="3" fill="#1c1210" />
      <path d="M33 46q6-4 12-1M55 45q6-3 12 1" stroke={l.brows} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M50 54c3 5 4 8 0 9" stroke={l.shade} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d={l.mouth} stroke="#7a2f2a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {l.front}
    </svg>
  );
}
