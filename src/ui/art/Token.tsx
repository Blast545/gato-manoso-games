// The cardboard pieces: a race tile in its owner's colour, and the round
// chips that sit next to it. Sizes are in map units (one cell is 40).

import type { JSX } from 'react';
import type { MarkerId, RaceId } from '../../engine/data';
import { CreatureArt } from './creatures';
import type { CreatureId } from './creatures';
import { ICON_PATHS } from './iconPaths';
import type { IconId } from './Icon';

const INK = '#1c1411';

export function IconAt({
  id,
  x,
  y,
  size,
  fill,
}: {
  id: IconId;
  x: number;
  y: number;
  size: number;
  fill: string;
}): JSX.Element {
  const s = size / 512;
  return (
    <path
      d={ICON_PATHS[id]}
      fill={fill}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}
    />
  );
}

export function CreatureAt({
  id,
  x,
  y,
  size,
}: {
  id: CreatureId;
  x: number;
  y: number;
  size: number;
}): JSX.Element {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 64})`}>
      <CreatureArt id={id} />
    </g>
  );
}

function CountBadge({ x, y, n, fill }: { x: number; y: number; n: number; fill: string }): JSX.Element {
  return (
    <>
      <circle cx={x} cy={y} r={7.6} fill={fill} stroke="#fff6e0" strokeWidth={1.6} />
      <text className="piece-num" x={x} y={y + 4.2} fontSize={12} fill="#fff">
        {n}
      </text>
    </>
  );
}

/** Race tokens: the pile looks taller with 2 and 3+, the badge has the number. */
export function RaceTile({
  race,
  count,
  color,
  declined,
}: {
  race: RaceId;
  count: number;
  color: string;
  declined: boolean;
}): JSX.Element {
  const layers = Math.min(count, 3) - 1;
  const face = declined ? '#8d8a84' : color;
  return (
    <g>
      <ellipse cx={0} cy={14} rx={15} ry={4} fill="#000" opacity={0.35} />
      {Array.from({ length: layers }, (_, i) => (
        <rect
          key={i}
          x={-14}
          y={-14 + (layers - i) * 2.4}
          width={28}
          height={28}
          rx={5}
          fill={face}
          stroke={INK}
          strokeWidth={1.4}
        />
      ))}
      <rect x={-14} y={-14} width={28} height={28} rx={5} fill={face} stroke={INK} strokeWidth={1.4} />
      <rect
        x={-12.2}
        y={-12.2}
        width={24.4}
        height={24.4}
        rx={3.6}
        fill="none"
        stroke={declined ? color : '#fff6e0'}
        strokeWidth={declined ? 2.6 : 1.6}
        strokeDasharray={declined ? '4 2.4' : undefined}
      />
      <g opacity={declined ? 0.75 : 1}>
        <CreatureAt id={`race-${race}`} x={0} y={0} size={21.5} />
      </g>
      {declined && (
        <>
          <circle cx={-11} cy={-11} r={6} fill="#2b2f45" stroke="#fff6e0" strokeWidth={1.2} />
          <IconAt id="moon" x={-11} y={-11} size={8} fill="#ffe9a8" />
        </>
      )}
      <CountBadge x={11} y={11} n={count} fill={declined ? '#4a4742' : INK} />
    </g>
  );
}

export function MonsterPiece({ count }: { count: number }): JSX.Element {
  return (
    <g>
      <ellipse cx={0} cy={13} rx={13} ry={3.6} fill="#000" opacity={0.35} />
      <CreatureAt id="monster" x={0} y={-1} size={29} />
      <CountBadge x={11} y={10} n={count} fill="#7a1f1a" />
    </g>
  );
}

/** A Popular Place or Righteous Relic. */
export function MarkerPiece({ id, kind }: { id: MarkerId; kind: 'place' | 'relic' }): JSX.Element {
  return (
    <g>
      <circle r={12} fill={kind === 'place' ? '#f3e3bd' : '#ffd04a'} stroke={INK} strokeWidth={1.6} />
      <circle r={10} fill="none" stroke={kind === 'place' ? '#b08a4a' : '#a86e10'} strokeWidth={0.9} />
      <IconAt id={id} x={0} y={0} size={15.5} fill="#3a2114" />
    </g>
  );
}
