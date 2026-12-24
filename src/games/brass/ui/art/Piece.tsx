// The painted pieces: rendered from our own 3D models by scripts/brass-art.

import type { JSX } from 'react';
import type { Industry } from '../../engine/data';
import beer from '../../art/beer.webp';
import boat from '../../art/boat.webp';
import brewery from '../../art/brewery.webp';
import coal from '../../art/coal.webp';
import cotton from '../../art/cotton.webp';
import cubeCoal from '../../art/cube-coal.webp';
import cubeIron from '../../art/cube-iron.webp';
import goods from '../../art/goods.webp';
import iron from '../../art/iron.webp';
import pottery from '../../art/pottery.webp';
import train from '../../art/train.webp';

const PICTURES = { beer, boat, brewery, coal, cotton, cubeCoal, cubeIron, goods, iron, pottery, train } as const;

export type PieceId = keyof typeof PICTURES;

/** A piece within a line of text or a button. */
export function Piece({ id, className }: { id: PieceId; className?: string }): JSX.Element {
  return <img src={PICTURES[id]} alt="" className={className ? `piece ${className}` : 'piece'} draggable={false} />;
}

/** The same piece inside another drawing, centred on a point. */
export function PieceMark({
  id,
  x,
  y,
  size,
  opacity,
}: {
  id: PieceId;
  x: number;
  y: number;
  size: number;
  opacity?: number;
}): JSX.Element {
  return (
    <image href={PICTURES[id]} x={x - size / 2} y={y - size / 2} width={size} height={size} opacity={opacity} />
  );
}

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'] as const;

/** An industry tile as it lies on a player's own board. */
export function TileFace({
  industry,
  color,
  level,
}: {
  industry: Industry;
  color: string;
  level?: number | undefined;
}): JSX.Element {
  return (
    <span className="tile-face" style={{ backgroundColor: color }}>
      <Piece id={industry} />
      {level !== undefined && <b title={`Level ${level}`}>{ROMAN[level]}</b>}
    </span>
  );
}
