// A player's land. Draws what it is given and reports taps; which cells can be
// tapped is decided elsewhere.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { JSX, RefObject } from 'react';
import type { Animal, Habitat, Tile } from '../engine/data';
import { hexOf, neighbors } from '../engine/hex';
import type { Land } from '../engine/types';
import { ANIMAL_NAME, HABITAT_NAME } from './looks';
import { HEX, HabitatHex } from './art/Hexes';

const WIDTH = 86.6;
const HEIGHT = 75;
/** Hexagons are drawn at least this large on phones, 40 pixels across. */
const READABLE = 40 / WIDTH;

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
  // Half a hexagon, and the thick outline of a piece being laid.
  const [left, right] = [Math.min(...xs) - 47, Math.max(...xs) + 47];
  const [top, bottom] = [Math.min(...ys) - 54, Math.max(...ys) + 54];
  const width = Math.max(right - left, least * WIDTH);
  const height = Math.max(bottom - top, least * HEIGHT);
  return { x: (left + right - width) / 2, y: (top + bottom - height) / 2, width, height };
}

function describe({ habitat, homes, den, animal = null }: Hexagon): string {
  if (!habitat) return 'Campfire';
  const name = HABITAT_NAME[habitat];
  if (animal) return `${name}, ${ANIMAL_NAME[animal]}`;
  if (den) return `${name}, den for a ${ANIMAL_NAME[den]}`;
  return homes.length > 0 ? `${name}, home for a ${homes.map((a) => ANIMAL_NAME[a]).join(' or a ')}` : name;
}

/** The animals printed on a hex. A firefly marks a den. */
function Homes({ homes, den }: { homes: readonly Animal[]; den: Animal | null }): JSX.Element {
  return (
    <>
      {homes.map((animal, i) => {
        const x = (i - (homes.length - 1) / 2) * 41;
        const radius = homes.length > 1 ? 20.5 : 26;
        return (
          <g key={animal} transform={`translate(${x} 0)`}>
            <use href={`#sierra-${animal}`} transform={`scale(${(radius - 2) / 32})`} />
            <circle r={radius} fill="none" stroke="#fffdf0" strokeWidth={3} strokeDasharray="6 4.5" />
            {den === animal && <use href="#sierra-firefly" transform="translate(18 -20) scale(1.15)" />}
          </g>
        );
      })}
    </>
  );
}

interface Hexagon {
  habitat: Habitat | null;
  homes: readonly Animal[];
  den: Animal | null;
  animal?: Animal | null;
}

export function LandHex({ habitat, homes, den, animal = null }: Hexagon): JSX.Element {
  return (
    <>
      <HabitatHex habitat={habitat} />
      {animal ? (
        <g transform="scale(1.12)">
          <circle r={35} fill="#fffdf0" />
          <use href={`#sierra-${animal}`} />
        </g>
      ) : (
        <Homes homes={homes} den={den} />
      )}
    </>
  );
}

export interface Ghost {
  cells: readonly string[];
  tiles: readonly Tile[];
}

function useSize(ref: RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/** Scroll no further than needed to show these cells, or the nearest if they are far apart. */
function show(el: HTMLElement, cells: readonly string[], view: View, scale: number): void {
  const at = cells.map(spot).map(({ x, y }) => ({ x: (x - view.x) * scale, y: (y - view.y) * scale }));
  const margin = 56 * scale;
  const spread = (values: number[]): number => Math.max(...values) - Math.min(...values) + 2 * margin;
  const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)];
  const middle = { x: el.scrollLeft + el.clientWidth / 2, y: el.scrollTop + el.clientHeight / 2 };
  const away = (p: { x: number; y: number }): number => Math.hypot(p.x - middle.x, p.y - middle.y);
  const all = spread(xs) <= el.clientWidth && spread(ys) <= el.clientHeight;
  const shown = all ? at : [...at].sort((a, b) => away(a) - away(b)).slice(0, 1);
  for (const { x, y } of shown) {
    el.scrollLeft = Math.min(x - margin, Math.max(el.scrollLeft, x + margin - el.clientWidth));
    el.scrollTop = Math.min(y - margin, Math.max(el.scrollTop, y + margin - el.clientHeight));
  }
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
  const [whole, setWhole] = useState(false);
  const view = viewOf(land, 1, 5, ghost?.cells);
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const fitting = Math.min(size.width / view.width, size.height / view.height);
  const crowded = zoomable && size.width > 0 && fitting < READABLE;
  const scale = crowded && !whole ? READABLE : null;

  // Scroll so that the land stays put when the picture grows around it, and
  // start in its middle.
  const looking = useRef('');
  const before = useRef<{ view: View; scale: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const last = before.current;
    before.current = scale === null ? null : { view, scale };
    if (!el || scale === null) return;
    if (last) {
      el.scrollLeft += (last.view.x - view.x) * scale;
      el.scrollTop += (last.view.y - view.y) * scale;
    } else {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
    // Bring what the player now has to look at into view, once.
    const focus = ghost?.cells ?? [...targets.keys()].filter((k) => land[k]);
    if (looking.current !== focus.join()) show(el, focus, view, scale);
    looking.current = focus.join();
  });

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
      <div className="board" data-testid="board" ref={box}>
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          style={scale ? { width: view.width * scale, height: view.height * scale, flex: 'none' } : undefined}
        >
          {Object.entries(land).map(([key, cell]) => {
            const target = targets.get(key);
            const text = describe(cell);
            return (
              <g
                key={key}
                transform={at(key)}
                className={target === undefined ? 'cell' : 'cell target'}
                aria-label={target ? `${text}: ${target} points` : text}
                {...tap(key)}
              >
                <g className={recent.has(key) ? 'fresh' : undefined}>
                  <LandHex {...cell} />
                </g>
                <path d={HEX} className={selected === key ? 'rim chosen' : 'rim'} />
                {target !== undefined && target !== '' && (
                  <g className="hint" transform="translate(0 31)">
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
            const tile = ghost.tiles[i];
            return tile && (
              <g key={i} transform={at(key)} className="ghost" onClick={() => onTap(key)} data-testid={`ghost-${i}`}>
                <LandHex {...tile} />
                <path d={HEX} className="rim" />
              </g>
            );
          })}
        </svg>
      </div>
      {crowded && (
        <button className="zoom" onClick={() => setWhole(!whole)} data-testid="zoom">
          {whole ? 'Closer' : 'See it all'}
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
          <LandHex habitat={cell.habitat} homes={[]} den={null} animal={cell.animal} />
          <path d={HEX} className="rim" />
        </g>
      ))}
    </svg>
  );
}
