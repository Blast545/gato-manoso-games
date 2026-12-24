// The habitats, drawn on hexagons of radius 50 around 0,0. Every page that
// shows land or animals renders <Defs> once; the rest refers to it by id.

import type { JSX } from 'react';
import { ANIMALS, HABITATS } from '../../engine/data';
import type { Animal, Habitat } from '../../engine/data';
import { AnimalToken } from './Animals';

export const HEX = 'M0-50 43.3-25V25L0 50-43.3 25V-25Z';

const conifer = (x: number, y: number, s: number): string =>
  `M${x} ${y - 26 * s}l${9 * s} ${13 * s}h${-4 * s}l${7 * s} ${12 * s}h${-24 * s}l${7 * s} ${-12 * s}h${-4 * s}Z`;

const ART: Record<Habitat | 'camp', { base: string; art: JSX.Element }> = {
  peaks: {
    base: '#93a9d6',
    art: (
      <>
        <path d="M-50 50V14l20-26 14 16L6-34l24 38 10-10 14 20v36Z" fill="#6078ae" />
        <path d="M6-34 30 4 20 12 12 2 6 14-2 4-12 6Z" fill="#fff" />
        <path d="M-30-12-16 4-24 6-30 0-37 4-40 2Z" fill="#fff" />
        <path d="M6-34 30 4l24 12v34H14c4-20-2-30 2-46Z" fill="#46598c" opacity={0.45} />
        <path d="M-50 50V32c20-8 34 6 52-2s30-4 50 2v18Z" fill="#40548a" />
      </>
    ),
  },
  forest: {
    base: '#3f9159',
    art: (
      <>
        <path d={[conifer(-26, -10, 0.9), conifer(4, -18, 0.9), conifer(31, -6, 0.9)].join('')} fill="#1f6a45" />
        <path d={[conifer(-12, 12, 1.1), conifer(20, 14, 1.1), conifer(-40, 20, 1)].join('')} fill="#17553a" />
        <path d={[conifer(-26, 40, 1.2), conifer(4, 44, 1.3), conifer(34, 40, 1.1)].join('')} fill="#0f4230" />
      </>
    ),
  },
  grassland: {
    base: '#f3c64c',
    art: (
      <>
        <path d="M-50-14c22-14 40-8 58-2s28 2 44-6v72H-50Z" fill="#e5ac32" />
        <path d="M-50 16c20-10 34 2 52 2s34-14 50-10v42H-50Z" fill="#cf9226" />
        <path
          d="M-26-2v-9M-26-2l-5-7M-26-2l5-7M22 2v-9M22 2l-5-7M22 2l5-7M-8 32v-10M-8 32l-6-8M-8 32l6-8M28 30v-9M28 30l-5-7M28 30l5-7M0-22v-8M0-22l-4-6M0-22l4-6"
          stroke="#8f6212"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <g fill="#e2553c">
          <circle cx={-32} cy={20} r={3} />
          <circle cx={10} cy={14} r={3} />
          <circle cx={-14} cy={-26} r={2.6} />
          <circle cx={34} cy={-16} r={2.6} />
        </g>
      </>
    ),
  },
  lagoon: {
    base: '#4cc0cb',
    art: (
      <>
        <path d="M-50 4c20-10 36 6 54 2s30-10 48-2v48H-50Z" fill="#2fa3b5" />
        <path
          d="M-34-18q6-5 12 0t12 0M6-28q6-5 12 0t12 0M-32 12q6-5 12 0t12 0M8 6q6-5 12 0t12 0M-10 32q6-5 12 0t12 0"
          stroke="#e2fbf8"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        <path d="M-22 34a9 5 0 1 0 1-7l5 4ZM26-10a8 4.5 0 1 0 1-6l5 4Z" fill="#3b8f5a" />
        <circle cx={-17} cy={27} r={3} fill="#ffd3e0" />
      </>
    ),
  },
  canyon: {
    base: '#f0a071',
    art: (
      <>
        <path d="M-50 52V-10h18l4-14h20l5 22h10l5-28h24l5 20h10v62Z" fill="#c9583a" />
        <path d="M-32-10l4-14h20l3 14ZM14-16l3-14h24l3 14Z" fill="#a63f2c" />
        <path d="M-50 6h42l3 8h56v8H-50Z" fill="#e98a5b" />
        <path d="M-50 30h100v7H-50Z" fill="#a63f2c" />
      </>
    ),
  },
  camp: {
    base: '#57466b',
    art: (
      <>
        <circle r={33} fill="#6f5880" />
        <path d="M-20 22 14 10M-14 10 20 22" stroke="#3a2a20" strokeWidth={7} strokeLinecap="round" />
        <path d="M0-28c4 12 17 16 15 30C14 13 7 17 0 17S-14 12-15 3c-1-8 6-10 6-19 4 2 6 5 6 8 3-6 4-12 3-20Z" fill="#ff9a2e" />
        <path d="M1-6c2 6 8 9 6 16-1 4-4 6-7 6s-7-2-7-7c0-6 6-8 8-15Z" fill="#ffe27a" />
      </>
    ),
  },
};

export const BASE = Object.fromEntries(
  Object.entries(ART).map(([k, v]) => [k, v.base]),
) as Record<Habitat | 'camp', string>;

export function Defs(): JSX.Element {
  return (
    <svg className="defs" aria-hidden="true">
      <defs>
        <clipPath id="sierra-hex">
          <path d={HEX} />
        </clipPath>
        <clipPath id="sierra-token">
          <circle r={30} />
        </clipPath>
        {([...HABITATS, 'camp'] as const).map((h) => (
          <g key={h} id={`sierra-${h}`}>
            <g clipPath="url(#sierra-hex)">
              <path d={HEX} fill={ART[h].base} />
              {ART[h].art}
            </g>
          </g>
        ))}
        {ANIMALS.map((a) => (
          <g key={a} id={`sierra-${a}`}>
            <AnimalToken animal={a} />
          </g>
        ))}
        <g id="sierra-firefly">
          <circle cy={4} r={11} fill="#ffe25a" opacity={0.6} />
          <path d="M-1-3c-6-8-13-6-12-1 1 4 8 5 12 3ZM1-3c6-8 13-6 12-1-1 4-8 5-12 3Z" fill="#fff" stroke="#4d5a4a" strokeWidth={1.2} />
          <path d="M-4 0h8c2 6 0 13-4 13S-6 6-4 0Z" fill="#fff04a" stroke="#c98a00" strokeWidth={1.4} />
          <path d="M-4.5-1c0-9 9-9 9 0 0 3-9 3-9 0Z" fill="#2f3b33" />
        </g>
      </defs>
    </svg>
  );
}

export const HabitatHex = ({ habitat }: { habitat: Habitat | null }): JSX.Element => (
  <use href={`#sierra-${habitat ?? 'camp'}`} />
);

/** An animal's token as an inline picture. */
export function AnimalIcon({ animal, className = 'token' }: { animal: Animal; className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="-33 -33 66 66" aria-hidden="true">
      <use href={`#sierra-${animal}`} />
    </svg>
  );
}

export function HabitatIcon({ habitat }: { habitat: Habitat }): JSX.Element {
  return (
    <svg className="token" viewBox="-45 -51 90 102" aria-hidden="true">
      <use href={`#sierra-${habitat}`} />
    </svg>
  );
}

export function Firefly(): JSX.Element {
  return (
    <svg className="firefly" viewBox="-15 -14 30 28" aria-hidden="true">
      <use href="#sierra-firefly" />
    </svg>
  );
}
