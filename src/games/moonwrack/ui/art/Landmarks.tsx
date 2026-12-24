// The drowned city's landmarks, each standing on the wet sand. Lamps that
// players light are strung across the picture.

import type { JSX } from 'react';

const STONE = '#1b3b49';
const SIDE = '#122c39';
const EDGE = '#4d8088';
const LIT = '#ffcf73';

/** Arched windows with light in them. */
const Arches = ({ at, w = 7, h = 12 }: { at: [number, number][]; w?: number; h?: number }): JSX.Element => (
  <path
    fill={LIT}
    d={at.map(([x, y]) => `M${x} ${y + h}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`).join('')}
  />
);

const DRAWINGS: Record<string, () => JSX.Element> = {
  fishmarket: () => (
    <>
      <path d="M34 98V56h132v42Z" fill={STONE} />
      <path d="M28 56 42 38h116l14 18Z" fill={SIDE} />
      <path d="M86 38V22h28v16Z" fill={STONE} />
      <path d="m82 22 18-12 18 12Z" fill={SIDE} />
      <Arches at={[[42, 66], [72, 66], [102, 66], [132, 66]]} w={24} h={32} />
      <path d="M36 56h32l-3 11H39ZM68 56h32l-3 11H71ZM100 56h32l-3 11h-26ZM132 56h32l-3 11h-26Z" fill="#d86a5b" />
      <path d="M44 56h8l-1 11h-7ZM76 56h8l-1 11h-7ZM108 56h8l-1 11h-7ZM140 56h8l-1 11h-7Z" fill="#f7e6c4" />
      <path d="M90 29q8-7 16 0l5-4v8l-5-4q-8 7-16 0Z" fill={LIT} />
      <path d="M44 88h20v10H44ZM106 88h20v10h-20Z" fill="#6b3f2a" />
      <path d="M46 87q4-6 8 0M54 87q4-6 8 0M108 87q4-6 8 0M116 87q4-6 8 0" stroke="#9fd8e0" strokeWidth="3" fill="none" />
    </>
  ),
  greenhouse: () => (
    <>
      <path d="M44 98V66q0-46 56-50 56 4 56 50v32Z" fill="#4f9a5c" opacity="0.55" />
      <path d="M100 96C84 80 90 62 74 54c18-4 24 8 26 18 2-16 14-26 32-22-18 8-18 28-26 46Z" fill="#b9e27a" />
      <path d="M62 98c-2-14 4-22 14-24M140 98c2-12-4-20-12-22" stroke="#8fcb52" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path
        d="M44 98V66q0-46 56-50 56 4 56 50v32M44 66h112M100 16v82M72 24q-6 20-6 74M128 24q6 20 6 74M54 42h92"
        fill="none" stroke="#d5efd8" strokeWidth="2.6"
      />
      <path d="M96 16V6h8v10Z" fill={EDGE} />
      <path d="M150 60c14 2 16 14 10 24M50 44c-14 0-20 12-14 24" stroke="#3f7a35" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M38 98h124v5H38Z" fill={STONE} />
    </>
  ),
  bakery: () => (
    <>
      <path d="M126 50V14h18v44Z" fill={SIDE} />
      <path d="M122 10h26v7h-26Z" fill={EDGE} />
      <path d="M134 6c-8-10 6-12 0-22M142 6c8-8-2-14 6-22" stroke="#f7e6c4" strokeWidth="4" opacity="0.5" fill="none" strokeLinecap="round" />
      <path d="M52 98 48 56h102l4 42Z" fill="#6d4a3c" />
      <path d="M36 60C62 50 78 32 88 18c20 18 48 28 78 34l-4 10q-60-6-124 6Z" fill="#a5482f" />
      <path d="M58 53q18-8 30-22M86 46q8-6 12-16M118 48q-12-6-20-16" stroke="#d9774a" strokeWidth="2.5" fill="none" />
      <circle cx="80" cy="77" r="14" fill={LIT} />
      <path d="M80 63v28M66 77h28" stroke="#6d4a3c" strokeWidth="2.5" />
      <path d="M112 98V76a12 12 0 0 1 24 0v22Z" fill="#2c1b22" />
      <path d="M115 98V77a9 9 0 0 1 18 0v21Z" fill="#ff9a4d" />
      <path d="M46 66H30v4" stroke={EDGE} strokeWidth="2.5" fill="none" />
      <path d="M22 78q0-8 8-8t8 8-8 6-8-6m4 6 8-10m-8 0 8 10" stroke="#ffcf73" strokeWidth="2.6" fill="none" />
    </>
  ),
  theatre: () => (
    <>
      <path d="M40 98V50h120v48Z" fill="#2c2350" />
      <path d="m30 50 70-34 70 34Z" fill="#43357a" />
      <path d="m48 46 52-25 52 25Z" fill="#2c2350" />
      <path d="M64 98V58h72v40Z" fill={LIT} />
      <path d="M64 58h72v5q-9 8-18 0-9 8-18 0-9 8-18 0-9 8-18 0Z" fill="#c4486a" />
      <path d="M64 58q22 14 8 40h-8ZM136 58q-22 14-8 40h8Z" fill="#c4486a" />
      <path d="M94 98V84q-2-10 6-12 8 2 6 12v14Z" fill="#2c2350" />
      <circle cx="100" cy="70" r="4" fill="#2c2350" />
      <path d="M44 98V52h8v46ZM54 98V52h6v46ZM140 98V52h6v46ZM148 98V52h8v46Z" fill="#8a78cf" />
      <path d="M88 31q6 3 12 0v7q-2 8-6 8t-6-8Z" fill="#f7e6c4" />
      <path d="M100 31q6 3 12 0v7q-2 8-6 8t-6-8Z" fill="#ad90f5" />
      <path d="M36 98h128v5H36Z" fill="#1c1638" />
    </>
  ),
  menagerie: () => (
    <>
      <path d="M50 98V60a50 44 0 0 1 100 0v38Z" fill="#17404a" />
      <path d="M72 92c-4-30 18-46 34-30 12 12 0 30-14 22-8-6 0-16 8-11" fill="none" stroke="#e98d6c" strokeWidth="9" strokeLinecap="round" />
      <circle cx="124" cy="62" r="7" fill={LIT} />
      <circle cx="125" cy="62" r="3" fill="#12242e" />
      <path d="M116 92q8-14 22-10l-4 10Z" fill="#8fcb52" />
      <path
        d="M50 98V60a50 44 0 0 1 100 0v38M66 98V34M83 98V20M100 98V14M117 98V20M134 98V34M50 62h100"
        fill="none" stroke="#d9c08a" strokeWidth="3"
      />
      <circle cx="100" cy="11" r="5" fill="#ffcf73" />
      <path d="M42 98h116v6H42Z" fill="#6a5838" />
    </>
  ),
  workshops: () => (
    <>
      <path d="M26 98V58l16-20 16 20v40Z" fill={STONE} />
      <path d="M58 98V46l18-26 18 26v52Z" fill="#285563" />
      <path d="M94 98V60l17-20 17 20v38Z" fill={STONE} />
      <path d="M128 98V48l21-26 21 26v50Z" fill="#285563" />
      <path d="m22 60 20-26 18 24M54 48l22-32 22 32M92 62l19-26 19 26M124 50l25-32 25 32" fill="none" stroke="#c0643c" strokeWidth="4.5" />
      <g fill="none" stroke="#ff9f52">
        <circle cx="149" cy="62" r="10" strokeWidth="4" />
        <circle cx="149" cy="62" r="14" strokeWidth="4" strokeDasharray="4 5" />
        <circle cx="42" cy="66" r="6" strokeWidth="3" />
        <circle cx="42" cy="66" r="9" strokeWidth="3" strokeDasharray="3 4" />
      </g>
      <Arches at={[[69, 42], [79, 42], [104, 62], [113, 62]]} w={7} h={13} />
      <Arches at={[[34, 82], [67, 74], [103, 82], [141, 82]]} w={15} h={18} />
    </>
  ),
  pawnshop: () => (
    <>
      <path d="m64 98 8-62h58l8 62Z" fill="#33295c" />
      <path d="m58 40 38-32 46 30-6 6-40-24-32 26Z" fill="#7a64c4" />
      <path d="M92 32h16v12H92Z" fill={LIT} />
      <path d="M76 54h50l3 26H74Z" fill={LIT} />
      <path d="M75 67h52M88 54l-1 26M101 54v26M114 54l1 26" stroke="#33295c" strokeWidth="2.5" />
      <path d="M79 66v-5h4v5ZM92 66q3-8 6 0ZM106 66v-7l3-2 3 2v7ZM119 66q-2-6 2-7t2 7ZM79 79q3-7 6 0ZM92 79v-5h5v5ZM105 79l3-8 3 8ZM118 79v-6h6v6Z" fill="#33295c" />
      <path d="M92 98V86h20v12Z" fill="#1a1438" />
      <path d="M138 50h26M158 50v6M150 50v14M166 50v14" stroke={EDGE} strokeWidth="2.5" />
      <circle cx="158" cy="61" r="5.5" fill="#ffcf73" />
      <circle cx="150" cy="70" r="5.5" fill="#ffcf73" />
      <circle cx="166" cy="70" r="5.5" fill="#ffcf73" />
    </>
  ),
  mint: () => (
    <>
      <path d="M38 88C20 40 62 8 100 14c38-6 80 26 62 74Z" fill="#7d6f8d" />
      <path d="M100 14v70M78 17q-4 30 10 68M122 17q4 30-10 68M58 28q-2 30 20 58M142 28q2 30-20 58" fill="none" stroke="#b7a8c0" strokeWidth="3" />
      <path d="M52 86q48-42 96 0Z" fill="#231f36" />
      <circle cx="100" cy="76" r="25" fill="url(#mw-glow)" />
      <circle cx="100" cy="76" r="13" fill="#fff6e0" />
      <path d="M93 68q-5 5-3 11" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M32 86q12 6 22 0t23 0 23 0 23 0 23 0 22 0v14H32Z" fill="#5c5070" />
      <path d="M58 100v-7h8v7ZM134 100v-7h8v7Z" fill={LIT} />
    </>
  ),
  observatory: () => (
    <>
      <path d="M52 98V62h96v36Z" fill={STONE} />
      <path d="M46 62a54 48 0 0 1 108 0Z" fill="#3b3478" />
      <path d="M88 62q2-34 26-46l14 6q-22 14-22 40Z" fill="#120f2e" />
      <path d="m92 56 44-52 14 11-44 50Z" fill="#d9a65a" />
      <path d="m133 7 5-6 16 13-5 6Z" fill="#ffe3a0" />
      <path d="M44 60h112v6H44Z" fill={EDGE} />
      <Arches at={[[62, 74], [84, 74], [106, 74], [128, 74]]} w={10} h={18} />
      <path d="M30 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM62 8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" fill="#fff3cf" />
    </>
  ),
  belltower: () => (
    <g transform="rotate(5 100 100)">
      <path d="M78 102V30h44v72Z" fill={STONE} />
      <path d="M100 30h22v72h-22Z" fill={SIDE} />
      <path d="M72 32 100-2l28 34Z" fill="#9a4a33" />
      <path d="M84 60V46a16 14 0 0 1 32 0v14Z" fill={LIT} />
      <path d="M92 57q2-3 2-9a6 6 0 0 1 12 0q0 6 2 9Z" fill="#8a4c1f" />
      <circle cx="100" cy="58.5" r="2.5" fill="#8a4c1f" />
      <path d="M74 60h52v5H74Z" fill={EDGE} />
      <Arches at={[[87, 72], [106, 72]]} w={7} h={12} />
      <path d="M68 36q-8 12 0 24M58 30q-13 18 0 36M132 36q8 12 0 24M142 30q13 18 0 36" stroke="#ffcf73" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M92 102V94a8 8 0 0 1 16 0v8Z" fill="#0c1c26" />
      <path d="M78 96q6-8 0-18" stroke="#3f7a35" strokeWidth="5" fill="none" />
    </g>
  ),
  palace: () => (
    <>
      <path d="M30 98V62h140v36Z" fill={STONE} />
      <path d="M38 62V44h18v18ZM144 62V44h18v18ZM64 62V34h18v28ZM118 62V34h18v28ZM86 62V26h28v36Z" fill="#265566" />
      <path d="M34 45q2-14 13-22 11 8 13 22ZM140 45q2-14 13-22 11 8 13 22ZM60 35q2-15 13-23 11 8 13 23ZM114 35q2-15 13-23 11 8 13 23Z" fill="#3aa7ad" />
      <path d="M81 27q2-18 19-28 17 10 19 28Z" fill="#ffcf73" />
      <path d="M100-1v-8M47 23v-6M153 23v-6M73 12V5M127 12V5" stroke="#ffe9b0" strokeWidth="2.5" />
      <Arches at={[[44, 50], [150, 50], [70, 42], [124, 42]]} w={6} h={10} />
      <Arches at={[[91, 34], [102, 34]]} w={7} h={14} />
      <Arches at={[[38, 72], [54, 72], [70, 72], [122, 72], [138, 72], [154, 72]]} w={9} h={16} />
      <path d="M88 98V80a12 12 0 0 1 24 0v18Z" fill={LIT} />
      <path d="M100 68v30" stroke={STONE} strokeWidth="2.5" />
      <path d="M24 98h152v6H24Z" fill={EDGE} />
    </>
  ),
  gardens: () => (
    <>
      <path d="M26 98q-6-30 14-34 20 4 14 34ZM146 98q-6-30 14-34 20 4 14 34Z" fill="#2f6b3c" />
      <path d="M32 66q-8-18 8-24 16 6 8 24ZM152 66q-8-18 8-24 16 6 8 24Z" fill="#4b8f49" />
      <path d="M62 98V44a38 36 0 0 1 76 0v54h-12V46a26 26 0 0 0-52 0v52Z" fill={STONE} />
      <path d="M62 60q-10-6-4-18M138 62q12-8 4-24M70 24q-6-10 4-16M128 22q8-6 4-16" stroke="#8fcb52" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="58" r="30" fill="url(#mw-glow)" />
      <path d="M86 98q-2-26 14-28 16 2 14 28Z" fill="#a9b7b0" />
      <circle cx="100" cy="60" r="10" fill="#c7d2ca" />
      <path d="m88 54-1-14 7 6 6-9 6 9 7-6-1 14Z" fill="#ffcf73" />
      <path d="M95 60h2M103 60h2" stroke="#2c4640" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M92 68q8 14 16 0-1 16-8 18-7-2-8-18Z" fill="#dfe7df" />
      <g fill="#f18db0">
        <circle cx="66" cy="92" r="4" /><circle cx="78" cy="96" r="3" /><circle cx="126" cy="94" r="4" /><circle cx="137" cy="97" r="3" />
      </g>
    </>
  ),
};

export function LandmarkArt({ id, lamps }: { id: string; lamps: number }): JSX.Element {
  const Drawing = DRAWINGS[id] ?? DRAWINGS.palace;
  const shown = Math.min(lamps, 9);
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect y="-10" width="200" height="130" fill="url(#mw-sky)" />
      <circle cx="166" cy="30" r="20" fill="#fff3cf" opacity="0.85" />
      <path d="M0 88 20 74l16 10 22-20 20 18 30-14 34 16 24-14 34 18v20H0Z" fill="#244c5c" opacity="0.7" />
      <rect y="94" width="200" height="30" fill="url(#mw-sand)" />
      <circle cx="100" cy="78" r="66" fill="url(#mw-glow)" opacity="0.4" />
      {Drawing && <Drawing />}
      <g stroke="#a7d0c8" strokeWidth="1.5" opacity="0.5" strokeLinecap="round">
        <path d="M14 110h38M70 114h52M140 108h40" />
      </g>
      <path d="M78 106h44l-6 14H84Z" fill="#ffcf73" opacity="0.25" />
      {shown > 0 && (
        <>
          <path d="M8 18Q100 58 192 18" fill="none" stroke="#0c1c26" strokeWidth="1.8" />
          {Array.from({ length: shown }, (_, i) => {
            const t = (i + 1) / (shown + 1);
            const [x, y] = [8 + 184 * t, 18 + 80 * t * (1 - t)];
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="17" cy="8" fill="url(#mw-glow)" />
                <path d="M-3.5 2h7l1.5 12h-10Z" fill="#ffe08a" stroke="#6b3f1d" strokeWidth="1.5" />
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}
