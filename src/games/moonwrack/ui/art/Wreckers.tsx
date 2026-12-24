// Portraits of the ten wreckers, drawn from shared shapes: a face and a coat,
// with hair, hat and tools of their own.

import type { JSX } from 'react';

interface Look {
  sky: [string, string];
  skin: string;
  coat: string;
  trim: string;
  hair: string;
  /** Behind the head. */
  back?: JSX.Element;
  /** Over the face and coat. */
  front: JSX.Element;
  old?: boolean;
  smile?: number;
}

const LOOKS: Record<string, Look> = {
  nell: {
    sky: ['#5a2b2c', '#ff9d4d'], skin: '#f0b98d', coat: '#7d2f2b', trim: '#ffb648', hair: '#d9612c', smile: 4,
    back: <path d="M50 66q-10 34 2 44l14-6V60ZM110 66q10 34-2 44l-14-6V60Z" fill="#d9612c" />,
    front: (
      <>
        <path d="M57 52q4-20 24-20t23 20q-10-10-24-9-14 0-23 9Z" fill="#d9612c" />
        <path d="M46 46q34-16 68 0l-6-8q-2-22-28-22T52 38Z" fill="#3a2230" />
        <path d="M52 38q28-10 56 0l-1-6q-27-9-54 0Z" fill="#ffb648" />
        <circle cx="132" cy="70" r="24" fill="url(#mw-glow)" />
        <path d="M132 104V82M124 82h16l-3-20h-10ZM127 62l5-6 5 6" fill="#ffe08a" stroke="#6b3f1d" strokeWidth="2.5" />
      </>
    ),
  },
  osric: {
    sky: ['#0f3a50', '#56b8c9'], skin: '#8d5a3c', coat: '#1f6070', trim: '#9fe0e8', hair: '#e9e6dc', old: true, smile: 3,
    front: (
      <>
        <path d="M60 66q-2 30 20 34 22-4 20-34-6 10-20 9-14 1-20-9Z" fill="#e9e6dc" />
        <path d="M73 78q7 5 14 0" stroke="#5a2e22" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M50 50q-4-32 30-34 34 2 30 34-30-12-60 0Z" fill="#d8b04a" />
        <path d="M44 54q36-18 72 0l-4 5q-32-14-64 0Z" fill="#b38a2c" />
        <path d="M34 104q-8-28 10-30 14 0 8 14-6 8-12 2" stroke="#7ddc9a" strokeWidth="8" fill="none" strokeLinecap="round" />
        <circle cx="45" cy="74" r="1.8" fill="#12242e" />
      </>
    ),
  },
  dot: {
    sky: ['#3c2a3f', '#e08a5a'], skin: '#c98a5e', coat: '#5d4a34', trim: '#d9a65a', hair: '#2b1b20', smile: 5,
    back: (
      <>
        <circle cx="50" cy="42" r="15" fill="#2b1b20" />
        <circle cx="110" cy="42" r="15" fill="#2b1b20" />
      </>
    ),
    front: (
      <>
        <path d="M56 56q2-26 24-26t24 26q-8-12-24-12t-24 12Z" fill="#2b1b20" />
        <path d="M55 42q25-10 50 0" stroke="#6d4a2c" strokeWidth="5" fill="none" />
        <circle cx="70" cy="39" r="9" fill="#8fdbe6" stroke="#d9a65a" strokeWidth="4" />
        <circle cx="91" cy="39" r="9" fill="#8fdbe6" stroke="#d9a65a" strokeWidth="4" />
        <path d="m64 70 6 3M90 74l6-2" stroke="#6b3f2a" strokeWidth="3" strokeLinecap="round" />
        <path d="M122 106 134 74m-6-4q-2-8 5-10l1 7 6 2 4-6q4 8-5 12Z" fill="#c7d2d6" stroke="#c7d2d6" strokeWidth="4" strokeLinejoin="round" />
      </>
    ),
  },
  yarrow: {
    sky: ['#173c34', '#8cc37a'], skin: '#d9a883', coat: '#2f5b3a', trim: '#b9e27a', hair: '#6f9a4c', old: true, smile: 2,
    back: <path d="M80 22q-44 4-36 50 0 24-10 38h92q-10-14-10-38 8-46-36-50Z" fill="#6f9a4c" />,
    front: (
      <>
        <path d="M55 62q0-32 25-32t25 32q-6-18-25-22-19 4-25 22Z" fill="#8fbf5e" />
        <path d="M46 72q-6 18 2 34M114 72q6 18-2 34M40 66q-10 16-4 32" stroke="#8fbf5e" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M58 34q22-14 44 0" stroke="#3f6d35" strokeWidth="4" fill="none" />
        <g fill="#f7a8bd">
          <circle cx="62" cy="31" r="5" /><circle cx="80" cy="26" r="6" /><circle cx="98" cy="31" r="5" />
        </g>
        <g fill="#ffe08a">
          <circle cx="62" cy="31" r="2" /><circle cx="80" cy="26" r="2.5" /><circle cx="98" cy="31" r="2" />
        </g>
      </>
    ),
  },
  vesper: {
    sky: ['#1d1a40', '#7a66c9'], skin: '#efd3c0', coat: '#2a2350', trim: '#ad90f5', hair: '#15122c', smile: 1,
    front: (
      <>
        <path d="M54 68q-6-42 28-42 30 2 24 40-4-20-20-24-20 2-32 26Z" fill="#15122c" />
        <circle cx="70" cy="62" r="8.5" fill="#fff" fillOpacity="0.2" stroke="#ffcf73" strokeWidth="2.5" />
        <circle cx="91" cy="62" r="8.5" fill="#fff" fillOpacity="0.2" stroke="#ffcf73" strokeWidth="2.5" />
        <path d="M78.5 61h4" stroke="#ffcf73" strokeWidth="2.5" />
        <path d="m68 92 12 6 12-6-3 12-9-5-9 5Z" fill="#ad90f5" />
        <path d="M108 72q24-36 34-54-2 34-28 58Z" fill="#f7f2e4" />
        <path d="M110 78q20-34 32-58" stroke="#8a78cf" strokeWidth="2" fill="none" />
      </>
    ),
  },
  tobias: {
    sky: ['#0d3247', '#7fd3d6'], skin: '#6b4330', coat: '#b98a4a', trim: '#ffe3a0', hair: '#1d1516', smile: 5,
    back: <circle cx="80" cy="58" r="44" fill="#c08a3f" />,
    front: (
      <>
        <circle cx="80" cy="58" r="37" fill="none" stroke="#e3b766" strokeWidth="9" />
        <circle cx="80" cy="58" r="42" fill="none" stroke="#8a5a2c" strokeWidth="2" />
        <g fill="#fff0c4">
          <circle cx="80" cy="21" r="2.8" /><circle cx="43" cy="58" r="2.8" /><circle cx="117" cy="58" r="2.8" />
          <circle cx="54" cy="32" r="2.8" /><circle cx="106" cy="32" r="2.8" /><circle cx="54" cy="84" r="2.8" /><circle cx="106" cy="84" r="2.8" />
        </g>
        <path d="M60 50q4-18 20-18t20 18q-8-8-20-8t-20 8Z" fill="#1d1516" />
        <path d="M54 44q8-14 20-18" stroke="#fff" strokeWidth="4" opacity="0.5" fill="none" strokeLinecap="round" />
        <circle cx="122" cy="104" r="8" fill="#fff6e0" />
      </>
    ),
  },
  ines: {
    sky: ['#1c2747', '#6f8fc4'], skin: '#d49a72', coat: '#25406b', trim: '#8fdcf2', hair: '#1a1420', smile: 2,
    back: <path d="M58 40Q20 34 4 60q20-8 26 4-14 0-18 16 22-16 50-8ZM100 36q20-14 44-6-14 4-14 12 12 0 18 12-26-8-44 4Z" fill="#1a1420" />,
    front: (
      <>
        <path d="M54 58q0-32 28-32 26 2 24 32-8-18-28-18-14 2-24 18Z" fill="#1a1420" />
        <path d="M66 25q14-6 28 0" stroke="#8fdcf2" strokeWidth="4" fill="none" />
        <path d="m132 60-12 22h10l-8 22 22-28h-11l9-16Z" fill="#ffe08a" stroke="#a5661c" strokeWidth="1.5" />
      </>
    ),
  },
  bram: {
    sky: ['#2f2230', '#a57a6a'], skin: '#e0ab86', coat: '#5b4a58', trim: '#c9a36a', hair: '#7a4a2a', smile: 3,
    back: <path d="M104 60q34-10 40 30l-8 24h-36Z" fill="#8a6a48" />,
    front: (
      <>
        <path d="M58 70q0 26 22 26t22-26q-6 8-12 7-10-6-20 0-6 1-12-7Z" fill="#7a4a2a" />
        <path d="M74 81q6 4 12 0" stroke="#3a1f1a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M52 50q0-26 28-28 28 2 28 28-28-10-56 0Z" fill="#40566b" />
        <path d="M50 52q30-14 60 0v7q-30-14-60 0Z" fill="#c9a36a" />
        <path d="M66 28h12v11H66Z" fill="#d86a5b" />
        <path d="M130 70v-14m-5 14 10-10" stroke="#f7e6c4" strokeWidth="4" strokeLinecap="round" />
        <path d="M44 98h16v12H44Z" fill="#8fcb52" />
      </>
    ),
  },
  pia: {
    sky: ['#33263e', '#e3a77a'], skin: '#f3c9a6', coat: '#8a4a5c', trim: '#ffe3a0', hair: '#c9c2d6', smile: 4,
    back: <circle cx="80" cy="24" r="14" fill="#b3aac4" />,
    front: (
      <>
        <path d="M54 60q-2-30 26-30t26 30q-6-16-26-16t-26 16Z" fill="#c9c2d6" />
        <path d="m62 20 36 9" stroke="#ffcf73" strokeWidth="4" strokeLinecap="round" />
        <circle cx="91" cy="62" r="9" fill="#bfeaf0" fillOpacity="0.45" stroke="#d9a65a" strokeWidth="3.5" />
        <path d="M98 68q8 14 4 30" stroke="#d9a65a" strokeWidth="2" fill="none" />
        <circle cx="128" cy="92" r="15" fill="#fff6e0" stroke="#d9a65a" strokeWidth="4" />
        <path d="M128 92v-9M128 92l6 4" stroke="#3a2230" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  cormac: {
    sky: ['#14303d', '#9fbf9a'], skin: '#e8b795', coat: '#e0b23f', trim: '#fff0c4', hair: '#b5462c', old: true, smile: 3,
    back: <path d="M38 78Q32 14 80 12q48 2 42 66l-8 30H46Z" fill="#e0b23f" />,
    front: (
      <>
        <path d="M56 66q0 34 24 36 24-2 24-36-6 12-24 9-18 3-24-9Z" fill="#b5462c" />
        <path d="M73 81q7 5 14 0" stroke="#5a1f18" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M46 74q-4-46 34-48 38 2 34 48-4-32-34-34-30 2-34 34Z" fill="#c4952c" />
        <path d="M24 108V46" stroke="#6b3f2a" strokeWidth="5" />
        <path d="M24 46q-12-12-2-20 10-2 10 8" stroke="#c7d2d6" strokeWidth="5" fill="none" strokeLinecap="round" />
      </>
    ),
  },
};

export function WreckerArt({ id }: { id: string }): JSX.Element {
  const look = LOOKS[id] ?? LOOKS.nell;
  if (!look) return <svg viewBox="0 0 160 104" />;
  const { sky, skin, coat, trim, back, front, old, smile = 3 } = look;
  return (
    <svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id={`mw-sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky[0]} />
        <stop offset="1" stopColor={sky[1]} />
      </linearGradient>
      <rect width="160" height="110" fill={`url(#mw-sky-${id})`} />
      <circle cx="80" cy="54" r="47" fill="#fff3cf" opacity="0.18" />
      {back}
      <path d="M30 116q2-26 34-30h32q32 4 34 30Z" fill={coat} />
      <path d="M70 76h20v14q-10 9-20 0Z" fill={skin} />
      <path d="M70 80q10 8 20 0v5q-10 7-20 0Z" fill="#000" opacity="0.2" />
      <path d="M62 86q18 20 36 0l6 5q-24 26-48 0Z" fill={trim} />
      <path d="M58 56q0-24 22-24t22 24q0 28-22 31-22-3-22-31Z" fill={skin} />
      <path d="M92 36q10 8 10 22 0 24-18 29 12-20 8-51Z" fill="#000" opacity="0.1" />
      <ellipse cx="71" cy="62" rx="2.7" ry="3.4" fill="#1d1420" />
      <ellipse cx="90" cy="62" rx="2.7" ry="3.4" fill="#1d1420" />
      <path d="M65 54.5q6-3 10 0M86 54.5q5-3 10 0" stroke="#1d1420" strokeOpacity="0.7" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M80 62q-4 8 1 9" stroke="#000" strokeOpacity="0.3" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d={`M73 77q7.5 ${smile} 15 0`} stroke="#6b2a2a" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      <g fill="#ff7a5c" opacity="0.22">
        <circle cx="66" cy="71" r="5" /><circle cx="95" cy="71" r="5" />
      </g>
      {old && <path d="M63 68q3 3 6 2M92 70q4 1 6-2" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" fill="none" />}
      {front}
    </svg>
  );
}
