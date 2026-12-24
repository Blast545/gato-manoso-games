// The five animals, each on a round token of radius 32 around 0,0.

import type { JSX } from 'react';
import type { Animal } from '../../engine/data';

const FACES: Record<Animal, { ground: string; rim: string; art: JSX.Element }> = {
  condor: {
    ground: '#dbe6f5',
    rim: '#33415c',
    art: (
      <>
        <path d="M-15 32C-14 14-4 7 8 6c14 0 22 10 24 26Z" fill="#262a3a" />
        <path d="M-9 14c-5-3-4-9 1-10 1-5 7-6 10-3 5-3 10 0 10 5 5 1 6 7 2 10-6 4-17 3-23-2Z" fill="#fff" />
        <path d="M-5 5C-7-4-9-9-6-15c4-7 16-7 19 1 2 7-2 11-1 19-5 3-12 3-17 0Z" fill="#c9675a" />
        <path d="M-6-15c-1-6 3-9 7-7 5-3 12 0 11 6-6-3-12-3-18 1Z" fill="#8f3a3c" />
        <path d="M-6-14c-8-2-17 0-19 7-1 5 2 9 5 11 1-3 0-6 3-7 4 0 9 0 11-3Z" fill="#f1e3bf" />
        <circle cx={0} cy={-9} r={2.6} fill="#1c1c26" />
        <path d="M14 18c4 3 7 7 8 13M6 20c3 3 5 7 5 11" stroke="#5a6480" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  puma: {
    ground: '#cfe3c0',
    rim: '#7c4a1e',
    art: (
      <>
        <path d="M-20-6c-4-8-3-15 1-17 5 0 9 4 11 8ZM20-6c4-8 3-15-1-17-5 0-9 4-11 8Z" fill="#b87333" />
        <path d="M-17-10c-1-4-1-7 1-8 3 1 4 3 5 5ZM17-10c1-4 1-7-1-8-3 1-4 3-5 5Z" fill="#5a3218" />
        <path d="M0-19c13 0 21 9 21 20 0 13-10 22-21 22S-21 14-21 1c0-11 8-20 21-20Z" fill="#dc9a4e" />
        <path d="M0 5c4-2 11 0 11 7 0 6-6 10-11 10S-11 18-11 12C-11 5-4 3 0 5Z" fill="#fff4e0" />
        <path d="M-5 4h10c0 4-3 6-5 6s-5-2-5-6Z" fill="#6b3030" />
        <path d="M0 10v4M0 14c-2 3-5 3-7 1M0 14c2 3 5 3 7 1" stroke="#6b3030" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        <path d="M-15-2c3-4 8-3 9 1-3 2-7 2-9-1ZM15-2c-3-4-8-3-9 1 3 2 7 2 9-1Z" fill="#fff4e0" />
        <circle cx={-9.5} cy={-1.8} r={2.3} fill="#25301c" />
        <circle cx={9.5} cy={-1.8} r={2.3} fill="#25301c" />
        <path d="M-4-17-2-10M4-17 2-10" stroke="#a9682c" strokeWidth={2.4} strokeLinecap="round" />
      </>
    ),
  },
  toucan: {
    ground: '#ffe489',
    rim: '#1d2530',
    art: (
      <>
        <path d="M-6 32C-6 20-3 10-2 2-4-12 6-21 16-18c12 3 13 16 12 26-1 9-1 16 0 22Z" fill="#1d2530" />
        <path d="M-2 0C0-8 6-10 12-8c5 3 5 12 1 18-5 5-14 5-15-2Z" fill="#fffbe8" />
        <path d="M-1 9c4 4 10 4 14 1-1 5-12 8-14-1Z" fill="#e2483b" />
        <path d="M5-14C-6-20-24-17-29-5c-2 5-1 9 1 11C-20-1-8 1 4 1c5-3 6-11 1-15Z" fill="#f5892a" />
        <path d="M-29-5c-2 5-1 9 1 11 2-2 5-4 8-5-2-4-3-7-1-11-4 1-7 3-8 5Z" fill="#1d2530" />
        <path d="M-20-2C-12-6-3-7 6-6" stroke="#c4571b" strokeWidth={2} fill="none" />
        <circle cx={13} cy={-9} r={5} fill="#35a7d8" />
        <circle cx={13} cy={-9} r={2.6} fill="#10151c" />
      </>
    ),
  },
  capybara: {
    ground: '#c9ecdf',
    rim: '#5f3a22',
    art: (
      <>
        <path d="M-6 32c-2-10 0-18 6-22l24-8c6 8 8 20 7 30Z" fill="#8a5a38" />
        <path d="M-25-1c1-7 7-10 15-11 6-5 18-6 24 1 7 7 7 18 0 24-7 5-17 5-25 4-7 1-13-1-14-6-1-4-1-8 0-12Z" fill="#a8713f" />
        <path d="M-25 0c1-6 6-8 11-8 2 6 1 14-2 20-5 0-9-2-9-6-1-2-1-4 0-6Z" fill="#7b4d2f" />
        <path d="M-21-1c1-2 3-2 4 0M-23 9c4 2 9 2 13 0" stroke="#3a2214" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M12-11c0-5 5-7 8-4 2 3 1 7-3 9Z" fill="#6d4228" />
        <path d="M-5-3c2 2 5 2 7 0" stroke="#2a180e" strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <circle cx={0} cy={-19} r={7} fill="#f59a23" />
        <path d="M0-25c2-4 6-4 8-2-2 3-5 4-8 2Z" fill="#3c8a44" />
        <path d="M-3-21c1-2 2-2 3-2" stroke="#ffd48a" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  flamingo: {
    ground: '#fdf0d8',
    rim: '#b8345c',
    art: (
      <>
        <path d="M2 32c-1-9 5-15 14-16 8 0 13 3 14 8l-2 8Z" fill="#f0648b" />
        <path d="M10 22c6-4 13-3 18 1M13 28c4-3 9-3 13 0" stroke="#c93f69" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <path d="M9 24C-4 20 12 6 11-6 10-17-1-20-8-14" stroke="#f77fa1" strokeWidth={8} fill="none" strokeLinecap="round" />
        <circle cx={-7} cy={-13} r={8} fill="#f77fa1" />
        <path d="M-12-18c-7 1-11 6-11 12l5 1c2-4 5-5 9-5Z" fill="#ffe3d0" />
        <path d="M-23-7c-1 5 0 9 3 11 2-3 3-6 3-9Z" fill="#232129" />
        <circle cx={-6} cy={-15} r={2.2} fill="#232129" />
      </>
    ),
  },
};

/** The token, for use inside another drawing. */
export function AnimalToken({ animal }: { animal: Animal }): JSX.Element {
  const { ground, rim, art } = FACES[animal];
  return (
    <>
      <circle r={32} fill={ground} />
      <g clipPath="url(#sierra-token)">{art}</g>
      <circle r={30.5} fill="none" stroke={rim} strokeWidth={3.5} />
    </>
  );
}

/** The animal without its token, for scenery. */
export const AnimalArt = ({ animal }: { animal: Animal }): JSX.Element => FACES[animal].art;
