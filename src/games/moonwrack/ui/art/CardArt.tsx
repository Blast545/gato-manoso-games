// The picture on each card. Curios, figureheads and lanterns set an icon in a
// painted scene; landmarks and wreckers are drawn in Landmarks and Wreckers.

import type { JSX } from 'react';
import { ESSENCES, cardOf } from '../../engine/data';
import type { Card, Essence } from '../../engine/data';
import { hashString } from 'gato-manoso-template/rng';
import { Mark } from './Icon';
import type { IconId } from './Icon';
import { ICON_PATHS } from './iconPaths';
import { LandmarkArt } from './Landmarks';
import { HUES } from './palette';
import { WreckerArt } from './Wreckers';

const iconOf = (id: string): IconId => (id in ICON_PATHS ? (id as IconId) : 'shore');

/** What a card is mostly about: what it brings, else what it costs. */
export function toneOf(card: Card): Essence {
  const score = (e: Essence): number =>
    (card.harvest ?? []).reduce((n, h) => n + 3 * (h.gain[e] ?? 0), 0) +
    (card.powers ?? []).reduce((n, p) => n + 2 * (p.gain?.[e] ?? 0), 0) +
    (card.cost[e] ?? 0);
  return ESSENCES.reduce((a, b) => (score(b) > score(a) ? b : a));
}

/** Gradients shared by every picture; mounted once per screen. */
export function ArtDefs(): JSX.Element {
  return (
    <svg className="art-defs" width="0" height="0" aria-hidden="true">
      <defs>
        {ESSENCES.map((e) => {
          const { light, mid, dark, night } = HUES[e];
          return (
            <g key={e}>
              <radialGradient id={`mw-back-${e}`} cx="0.5" cy="0.42" r="0.75">
                <stop offset="0" stopColor={mid} />
                <stop offset="0.4" stopColor={dark} />
                <stop offset="1" stopColor={night} />
              </radialGradient>
              <linearGradient id={`mw-thing-${e}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.5" stopColor={light} />
                <stop offset="1" stopColor={mid} />
              </linearGradient>
            </g>
          );
        })}
        <linearGradient id="mw-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset="0.55" stopColor="#dba24f" />
          <stop offset="1" stopColor="#8a5227" />
        </linearGradient>
        <linearGradient id="mw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e2338" />
          <stop offset="0.6" stopColor="#2b5a70" />
          <stop offset="1" stopColor="#7fa79d" />
        </linearGradient>
        <linearGradient id="mw-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f6d74" />
          <stop offset="1" stopColor="#12303d" />
        </linearGradient>
        <radialGradient id="mw-glow">
          <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#ffb648" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb648" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function CurioArt({ card }: { card: Card }): JSX.Element {
  const tone = toneOf(card);
  const { light, dark, night } = HUES[tone];
  const seed = hashString(card.id);
  const at = (i: number, n: number): number => (Math.imul(seed ^ (i * 7919), 2654435761) >>> 0) % n;
  const tilt = at(1, 9) - 4;
  return (
    <svg viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="104" fill={`url(#mw-back-${tone})`} />
      <g fill={light} opacity="0.13">
        <path d={`M${30 + at(2, 30)} -5h16L${10 + at(2, 30)} 110h-34Z`} />
        <path d={`M${84 + at(3, 30)} -5h9L${76 + at(3, 30)} 110h-22Z`} />
      </g>
      <path d={`M0 ${84 + at(4, 5)}q40 ${-10 - at(5, 6)} 80-2t80-3v30H0Z`} fill={dark} opacity="0.8" />
      <path d={`M0 ${93 + at(6, 3)}q50-8 90 0t70-2v20H0Z`} fill={night} />
      {/* Kelp on one side, bubbles on the other. */}
      <g
        transform={at(7, 2) ? 'translate(160) scale(-1 1)' : undefined}
        fill="none"
        stroke={night}
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d={`M10 104q-8-16 0-28t-2-${22 + at(8, 14)}`} />
        <path d={`M22 104q7-12 1-20t3-${10 + at(9, 12)}`} />
        <g fill={light} stroke="none" opacity="0.6">
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={128 + at(10 + i, 24)} cy={16 + i * 17 + at(20 + i, 8)} r={1.4 + at(30 + i, 3)} />
          ))}
        </g>
      </g>
      <ellipse cx="80" cy="90" rx="34" ry="5" fill={night} opacity="0.65" />
      <g transform={`rotate(${tilt} 80 52)`}>
        <Mark id={iconOf(card.id)} x={82} y={53} size={64} fill={night} opacity={0.75} />
        <Mark id={iconOf(card.id)} x={80} y={50} size={64} fill={`url(#mw-thing-${tone})`} />
      </g>
    </svg>
  );
}

/** A carved head on the bow of a stranded ship. */
function FigureheadArt({ card }: { card: Card }): JSX.Element {
  return (
    <svg viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="104" fill="url(#mw-sky)" />
      <circle cx="122" cy="26" r="15" fill="#fff3cf" opacity="0.9" />
      <path d="M-4 40Q46 52 80 98L70 110H-4Z" fill="#4a2c22" />
      <path d="M-4 54Q36 64 66 100M-4 68Q26 76 48 104M-4 82Q14 88 26 104" fill="none" stroke="#2f1a17" strokeWidth="2.5" />
      <path d="M-4 40Q46 52 80 98" fill="none" stroke="#b97a3c" strokeWidth="4" />
      <path d="M58 100q20-14 44-6t62-4v20H50Z" fill="#12303d" />
      <Mark id={iconOf(card.id)} x={87} y={53} size={66} fill="#2a1713" />
      <Mark id={iconOf(card.id)} x={84} y={50} size={66} fill="url(#mw-wood)" />
    </svg>
  );
}

const GLASS: Record<string, string> = {
  pilot: '#ffc65a', smuggler: '#f4a9c4', reader: '#fff0c4', sleepless: '#c3aaff',
  storm: '#7fdcf2', rag: '#ff9a55', guide: '#a9dd72', cook: '#ff8d7a', keeper: '#fff7d6',
};

function LanternArt({ card }: { card: Card }): JSX.Element {
  const glass = GLASS[card.id] ?? '#ffc65a';
  return (
    <svg viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="104" fill="#0f2331" />
      <circle cx="80" cy="56" r="70" fill={glass} opacity="0.13" />
      <circle cx="80" cy="56" r="48" fill={glass} opacity="0.2" />
      <g transform="translate(23 17) scale(0.71)">
      <path d="M66 20a14 14 0 0 1 28 0" fill="none" stroke="#d9a65a" strokeWidth="3.5" />
      <path d="M58 30 68 18h24l10 12Z" fill="#8a5a2c" />
      <path d="M58 30h44v5H58Z" fill="#d9a65a" />
      <path d="M61 35h38l5 48H56Z" fill={glass} />
      <path d="M66 35h9l-3 48h-11Z" fill="#fff" opacity="0.45" />
      <Mark id={iconOf(card.id)} x={80} y={60} size={32} fill="#2a1a22" />
      <path d="M61 35 56 83M99 35l5 48" stroke="#8a5a2c" strokeWidth="3" />
      <path d="M52 83h56v6H52Z" fill="#d9a65a" />
      <path d="M56 89h48l-4 6H60Z" fill="#8a5a2c" />
      </g>
    </svg>
  );
}

export function CardArt({ id, lamps = 0 }: { id: string; lamps?: number }): JSX.Element {
  const card = cardOf(id);
  switch (card.group) {
    case 'landmark':
      return <LandmarkArt id={id} lamps={lamps} />;
    case 'wrecker':
      return <WreckerArt id={id} />;
    case 'figurehead':
      return <FigureheadArt card={card} />;
    case 'lantern':
      return <LanternArt card={card} />;
    case 'curio':
      return <CurioArt card={card} />;
  }
}
