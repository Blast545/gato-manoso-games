// A player's land. Draws what it is given and reports taps; which cells can be
// tapped is decided elsewhere.

import { useState } from 'react';
import type { JSX } from 'react';
import type { Animal, Habitat, Half } from '../engine/data';
import { hexOf, neighbors } from '../engine/hex';
import type { Land } from '../engine/types';
import { ANIMAL_NAME, HABITAT_NAME } from './looks';
import { HEX, HabitatHex } from './art/Hexes';

const WIDTH = 86.6;
const HEIGHT = 75;

const spot = (key: string): { x: number; y: number } => {
  const { q, r } = hexOf(key);
  return { x: WIDTH * (q + r / 2), y: HEIGHT * r };
};

const at = (key: string): string => {
  const { x, y } = spot(key);
  return `translate(${x.toFixed(1)} ${y})`;
};

export interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The land with room around it, and never so little that hexes become huge. */
export function viewOf(land: Land, rings: 0 | 1, least: number, also: readonly string[] = []): View {
  const cells = Object.keys(land);
  const spots = [...cells, ...(rings > 0 ? cells.flatMap((k) => neighbors(k)) : []), ...also].map(spot);
  const [xs, ys] = [spots.map((s) => s.x), spots.map((s) => s.y)];
  const [left, right] = [Math.min(...xs) - 46, Math.max(...xs) + 46];
  const [top, bottom] = [Math.min(...ys) - 52, Math.max(...ys) + 52];
  const width = Math.max(right - left, least * WIDTH);
  const height = Math.max(bottom - top, least * HEIGHT);
  return { x: (left + right - width) / 2, y: (top + bottom - height) / 2, width, height };
}

function describe(habitat: Habitat | null, animal: Animal | null, den: Animal | null): string {
  if (!habitat) return 'Campfire';
  const name = HABITAT_NAME[habitat];
  if (animal) return `${name}, ${ANIMAL_NAME[animal]}`;
  return den ? `${name}, den for a ${ANIMAL_NAME[den]}` : name;
}

/** A den: whoever is drawn here brings a firefly. */
export function Den({ animal }: { animal: Animal }): JSX.Element {
  return (
    <g>
      <circle r={24} fill="#fffdf0" opacity={0.5} />
      <use href={`#sierra-${animal}`} transform="scale(.56)" opacity={0.5} />
      <circle r={24} fill="none" stroke="#fffdf0" strokeWidth={3.5} strokeDasharray="7 5.6" />
      <use href="#sierra-firefly" transform="translate(21 -19) scale(1.05)" />
    </g>
  );
}

export function LandHex({
  habitat,
  den,
  animal = null,
}: Half & { animal?: Animal | null } | { habitat: null; den: null; animal?: null }): JSX.Element {
  return (
    <>
      <HabitatHex habitat={habitat} />
      {animal ? <use href={`#sierra-${animal}`} /> : den && <Den animal={den} />}
    </>
  );
}

export interface Ghost {
  cells: [string, string];
  halves: [Half, Half];
}

export function Board({
  land,
  targets,
  ghost,
  recent,
  selected,
  zoomable,
  onTap,
}: {
  land: Land;
  /** What can be tapped, with a label for each. */
  targets: ReadonlyMap<string, string>;
  /** A piece being laid. */
  ghost: Ghost | null;
  recent: ReadonlySet<string>;
  selected: string | null;
  zoomable: boolean;
  onTap: (key: string) => void;
}): JSX.Element {
  const [near, setNear] = useState(false);
  const zoom = zoomable && near;
  const view = viewOf(land, 1, 5, ghost?.cells);
  const tap = (key: string): Record<string, unknown> =>
    targets.has(key)
      ? {
          role: 'button',
          tabIndex: 0,
          onClick: () => onTap(key),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTap(key);
            }
          },
        }
      : {};
  const open = [...targets.keys()].filter((k) => !land[k] && !ghost?.cells.includes(k));

  return (
    <div className="board-wrap">
      <div className="board" data-testid="board">
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          style={zoom ? { width: view.width * 0.95, height: view.height * 0.95, flex: 'none' } : undefined}
        >
          {Object.entries(land).map(([key, cell]) => {
            const target = targets.get(key);
            const text = describe(cell.habitat, cell.animal, cell.den);
            return (
              <g
                key={key}
                transform={at(key)}
                className={target === undefined ? 'cell' : 'cell target'}
                aria-label={target ? `${text}: ${target} points` : text}
                {...tap(key)}
              >
                <g className={recent.has(key) ? 'fresh' : undefined}>
                  {cell.habitat ? (
                    <LandHex habitat={cell.habitat} den={cell.den} animal={cell.animal} />
                  ) : (
                    <HabitatHex habitat={null} />
                  )}
                </g>
                <path d={HEX} className={selected === key ? 'rim chosen' : 'rim'} />
                {target !== undefined && target !== '' && (
                  <g className="hint" transform={cell.den ? 'translate(0 30)' : undefined}>
                    <rect x={-24} y={-17} width={48} height={34} rx={17} />
                    <text y={8}>{target}</text>
                  </g>
                )}
              </g>
            );
          })}
          {open.map((key) => (
            <g key={key} transform={at(key)} className="open target" aria-label="Free place" {...tap(key)}>
              <path d={HEX} transform="scale(.9)" />
              <path d="M-9 0H9M0-9V9" className="plus" />
            </g>
          ))}
          {ghost?.cells.map((key, i) => {
            const half = ghost.halves[i as 0 | 1];
            return (
              <g key={i} transform={at(key)} className="ghost" onClick={() => onTap(key)} data-testid={`ghost-${i}`}>
                <LandHex {...half} />
                <path d={HEX} className="rim" />
              </g>
            );
          })}
        </svg>
      </div>
      {zoomable && (
        <button className="zoom" onClick={() => setNear(!near)} data-testid="zoom">
          {near ? 'See it all' : 'Closer'}
        </button>
      )}
    </div>
  );
}

/** A small picture of a land. */
export function MiniLand({ land, className = 'mini' }: { land: Land; className?: string }): JSX.Element {
  const view = viewOf(land, 0, 0);
  return (
    <svg className={className} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} aria-hidden="true">
      {Object.entries(land).map(([key, cell]) => (
        <g key={key} transform={at(key)}>
          {cell.habitat ? <LandHex habitat={cell.habitat} den={null} animal={cell.animal} /> : <HabitatHex habitat={null} />}
          <path d={HEX} className="rim" />
        </g>
      ))}
    </svg>
  );
}
