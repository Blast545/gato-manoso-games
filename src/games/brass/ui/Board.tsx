// The map: towns and their spaces, links, merchants and the two markets.

import { useEffect, useRef, useState } from 'react';
import type { JSX, KeyboardEvent } from 'react';
import { MARKETS } from '../engine/data';
import type { Cube, MerchantTown, Town as TownId } from '../engine/data';
import { PLACE_NAMES, ROUTES, SPACES_AT, isFarm } from '../engine/map';
import type { Place } from '../engine/map';
import type { GameState } from '../engine/types';
import { PieceMark } from './art/Piece';
import { BONUS_SHORT, REGIONS, REGION_COLORS, colorOf, faceOf } from './looks';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MARKET_BOX,
  PLACES,
  ROUTE_SHAPES,
  SLOT,
  isMerchant,
  slotCorners,
  townBox,
} from './mapLayout';
import { Scenery } from './Scenery';
import { TileArt } from './TileArt';

/** What can be tapped to go on with a move, with a label such as its price. */
export interface Targets {
  spaces: ReadonlyMap<string, string>;
  routes: ReadonlyMap<string, string>;
  /** By index in `state.merchants`. */
  merchants: ReadonlyMap<number, string>;
}

export interface Recent {
  spaces: ReadonlySet<string>;
  routes: ReadonlySet<string>;
}

/** Makes a drawing act as a button. */
function press(label: string, onPress: () => void): Record<string, unknown> {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: onPress,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      onPress();
    },
  };
}

function Tag({ x, y, text }: { x: number; y: number; text: string }): JSX.Element | null {
  if (text === '') return null;
  const w = 20 + text.length * 13;
  return (
    <g className="tag" transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y="-17" width={w} height="34" rx="17" />
      <text y="8">{text}</text>
    </g>
  );
}

function Routes({
  state,
  targets,
  recent,
}: {
  state: GameState;
  targets: Targets;
  recent: Recent;
}): JSX.Element {
  const canal = state.era === 'canal';
  const open = ROUTES.filter((r) => r.eras.includes(state.era));
  return (
    <g fill="none" strokeLinecap="round">
      {canal &&
        ROUTES.filter((r) => !r.eras.includes('canal')).map((r) => (
          <path key={r.id} d={ROUTE_SHAPES.get(r.id)?.d} className="route-later" />
        ))}
      {open.map((r) => {
        const d = ROUTE_SHAPES.get(r.id)?.d;
        const owner = state.links[r.id];
        const color = owner === undefined ? undefined : colorOf(owner);
        return (
          <g key={r.id} className={recent.routes.has(r.id) ? 'recent' : undefined}>
            {targets.routes.has(r.id) && <path d={d} className="route-target" />}
            <path d={d} className="route-bed" style={color ? { stroke: color } : undefined} />
            {canal ? (
              <>
                <path d={d} className={owner === undefined ? 'canal' : 'canal dug'} />
                <path d={d} className="canal-shine" />
              </>
            ) : (
              <>
                <path d={d} className={owner === undefined ? 'ties' : 'ties laid'} />
                <path d={d} className={owner === undefined ? 'rails' : 'rails laid'} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Who owns each link, and the links that can be tapped; drawn over the towns. */
function RouteMarks({
  state,
  targets,
  onRoute,
}: {
  state: GameState;
  targets: Targets;
  onRoute: (id: string) => void;
}): JSX.Element {
  const name = (id: string): string =>
    (ROUTES.find((r) => r.id === id)?.ends ?? [])
      .filter((e, _, all) => all.length === 2 || !isFarm(e))
      .map((e) => PLACE_NAMES[e])
      .join(' to ');
  return (
    <g fill="none">
      {ROUTES.map((r) => {
        const mid = ROUTE_SHAPES.get(r.id)?.mid;
        const owner = state.links[r.id];
        if (!mid || owner === undefined) return null;
        return (
          <g key={r.id} stroke="none">
            <rect x={mid.x - 30} y={mid.y - 18} width="60" height="36" rx="18" fill="#0d0c12" />
            <rect x={mid.x - 28} y={mid.y - 16} width="56" height="32" rx="16" fill={faceOf(owner)} stroke={colorOf(owner)} strokeWidth="2.5" />
            <PieceMark id={state.era === 'canal' ? 'boat' : 'train'} x={mid.x} y={mid.y - 1} size={state.era === 'canal' ? 46 : 38} />
          </g>
        );
      })}
      {[...targets.routes].map(([id, text]) => {
        const at = ROUTE_SHAPES.get(id);
        if (!at) return null;
        return (
          <g
            key={id}
            className="target"
            data-testid={`route-${id}`}
            {...press(`${name(id)}${text ? `, ${text}` : ''}`, () => onRoute(id))}
          >
            <path d={at.d} stroke="transparent" strokeWidth="54" pointerEvents="stroke" />
            <Tag x={at.mid.x} y={at.mid.y} text={text} />
          </g>
        );
      })}
    </g>
  );
}

/** A town's name on a ribbon in the colour of its region; merchants' are cream. */
function Banner({ x, y, text, color }: { x: number; y: number; text: string; color: string | null }): JSX.Element {
  const w = 24 + text.length * 13.6;
  return (
    <g transform={`translate(${x} ${y})`} className={color ? 'banner' : 'banner cream'}>
      <path d={`M${-w / 2 - 13} 6h26v22h-26l8-11ZM${w / 2 + 13} 6h-26v22h26l-8-11Z`} fill={color ?? '#b9a988'} className="banner-tail" />
      <rect x={-w / 2} width={w} height="25" rx="1.5" fill={color ?? '#eee0c2'} />
      <text y="19.5">{text}</text>
    </g>
  );
}

function Town({
  state,
  place,
  targets,
  recent,
  onSpace,
  onMerchant,
  onPlace,
}: {
  state: GameState;
  place: Place;
  targets: Targets;
  recent: Recent;
  onSpace: (id: string) => void;
  onMerchant: (index: number) => void;
  onPlace: (place: Place) => void;
}): JSX.Element {
  const box = townBox(place);
  const corners = slotCorners(place);
  const cx = box.x + box.w / 2;
  const merchant = isMerchant(place);
  const farm = isFarm(place);
  return (
    <g>
      <ellipse cx={cx} cy={box.y + box.h / 2} rx={box.w * 0.85} ry={box.h * 1.1} fill="url(#lamplight)" />
      <g className="town" data-testid={`town-${place}`} {...press(`${PLACE_NAMES[place]}: details`, () => onPlace(place))}>
        <rect
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          rx="5"
          className={merchant ? 'plate merchant' : 'plate'}
        />
        {!farm && (
          <Banner
            x={cx}
            y={box.y + box.h + 3}
            text={PLACE_NAMES[place].replace('-on-Trent', '')}
            color={merchant ? null : REGION_COLORS[REGIONS[place as TownId]]}
          />
        )}
        {merchant && <MerchantFront state={state} town={place} />}
      </g>
      {(SPACES_AT.get(place) ?? []).map((space, i) => {
        const corner = corners[i];
        if (!corner) return null;
        const tile = state.tiles[space.id];
        const target = targets.spaces.get(space.id);
        return (
          <g key={space.id} transform={`translate(${corner.x} ${corner.y})`}>
            <g className={recent.spaces.has(space.id) ? 'recent' : undefined} pointerEvents="none">
              {tile ? (
                <TileArt tile={tile} />
              ) : (
                <>
                  <rect width={SLOT} height={SLOT} rx="4" className="slot" />
                  {space.accepts.map((industry, k) => (
                    <PieceMark
                      key={industry}
                      id={industry}
                      x={space.accepts.length === 1 ? SLOT / 2 : k === 0 ? 26 : 47}
                      y={space.accepts.length === 1 ? SLOT / 2 : k === 0 ? 25 : 48}
                      size={space.accepts.length === 1 ? 58 : 43}
                    />
                  ))}
                </>
              )}
            </g>
            {target !== undefined && (
              <g
                className="target"
                data-testid={`space-${space.id}`}
                {...press(
                  `${PLACE_NAMES[place]}, space ${i + 1}${target ? `, ${target}` : ''}`,
                  () => onSpace(space.id),
                )}
              >
                <rect x="-3" y="-3" width={SLOT + 6} height={SLOT + 6} rx="7" className="target-ring" />
                <Tag x={SLOT / 2} y={-2} text={target} />
              </g>
            )}
          </g>
        );
      })}
      {merchant &&
        state.merchants.map((m, index) => {
          const nth = state.merchants.slice(0, index).filter((o) => o.town === m.town).length;
          const corner = corners[nth];
          const target = targets.merchants.get(index);
          if (m.town !== place || !corner || target === undefined) return null;
          return (
            <g
              key={index}
              className="target"
              data-testid={`merchant-${index}`}
              transform={`translate(${corner.x} ${corner.y})`}
              {...press(`Merchant in ${PLACE_NAMES[place]}${target ? `, ${target}` : ''}`, () =>
                onMerchant(index),
              )}
            >
              <rect x="-3" y="-3" width={SLOT + 6} height={SLOT + 6} rx="12" className="target-ring" />
              <Tag x={SLOT / 2} y={-2} text={target} />
            </g>
          );
        })}
    </g>
  );
}

/** The arch a merchant tile stands in. */
const SHIELD = 'M4 4H68V40C68 58 52 69 36 69S4 58 4 40Z';

/** The merchants of a town, their demand, their beer and what it earns. */
function MerchantFront({ state, town }: { state: GameState; town: MerchantTown }): JSX.Element {
  const box = townBox(town);
  const corners = slotCorners(town);
  const here = state.merchants.filter((m) => m.town === town);
  return (
    <g>
      {corners.map(({ x, y }, i) => {
        const m = here[i];
        const c = SLOT / 2;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={SHIELD} className={m && m.demand !== 'none' ? 'shield' : 'shield shut'} />
            {m?.demand === 'all' ? (
              <>
                <PieceMark id="pottery" x={c} y={23} size={36} />
                <PieceMark id="cotton" x={c - 15} y={44} size={32} />
                <PieceMark id="goods" x={c + 15} y={45} size={29} />
              </>
            ) : (
              m && m.demand !== 'none' && <PieceMark id={m.demand} x={c} y={c} size={52} />
            )}
            {m?.beer && <PieceMark id="beer" x={SLOT - 8} y={SLOT - 11} size={32} />}
          </g>
        );
      })}
      {here.length > 0 && (
        <text x={box.x + box.w / 2} y={box.y - 9} className="bonus">
          {BONUS_SHORT[town]}
        </text>
      )}
    </g>
  );
}

function MarketArt({ state }: { state: GameState }): JSX.Element {
  const column = (cube: Cube, x: number): JSX.Element => {
    const { size, empty } = MARKETS[cube];
    const left = state.market[cube];
    const rows = size / 2;
    return (
      <g transform={`translate(${x} 0)`}>
        <text x="50" y="29" className="market-title">
          {cube === 'coal' ? 'Coal' : 'Iron'}
        </text>
        {Array.from({ length: rows }, (_, row) => {
          const y = 40 + row * 32;
          return (
            <g key={row}>
              <circle cx="18" cy={y + 13} r="13" className="coin" />
              <text x="18" y={y + 20} className="market-price">
                {row + 1}
              </text>
              {[0, 1].map((k) => {
                // The cheapest cubes are bought first, so gaps start at £1.
                const filled = size - (row * 2 + k) <= left;
                const [cx, cy] = [51 + k * 29, y + 13];
                return filled ? (
                  <PieceMark key={k} id={cube === 'coal' ? 'cubeCoal' : 'cubeIron'} x={cx} y={cy} size={29} />
                ) : (
                  <rect key={k} x={cx - 11} y={cy - 11} width="22" height="22" rx="3" className="cube" />
                );
              })}
            </g>
          );
        })}
        {left === 0 && (
          <text x="56" y={40 + rows * 32 + 24} className="market-empty">
            now £{empty}
          </text>
        )}
      </g>
    );
  };
  return (
    <g transform={`translate(${MARKET_BOX.x} ${MARKET_BOX.y})`} data-testid="markets">
      <title>{`Markets: ${state.market.coal} coal and ${state.market.iron} iron left`}</title>
      <rect width={MARKET_BOX.w} height={MARKET_BOX.h} rx="5" className="plate" />
      <rect x="6" y="6" width={MARKET_BOX.w / 2 - 8} height={MARKET_BOX.h - 12} rx="3" className="coal-yard" />
      <rect x={MARKET_BOX.w / 2 + 2} y="6" width={MARKET_BOX.w / 2 - 8} height={MARKET_BOX.h - 12} rx="3" fill="url(#brickwork)" />
      {column('coal', 12)}
      {column('iron', 134)}
    </g>
  );
}

export function Board({
  state,
  targets,
  recent,
  zoomable,
  onSpace,
  onRoute,
  onMerchant,
  onPlace,
}: {
  state: GameState;
  targets: Targets;
  recent: Recent;
  /** On a small screen the map is larger than its frame and can be dragged. */
  zoomable: boolean;
  onSpace: (id: string) => void;
  onRoute: (id: string) => void;
  onMerchant: (index: number) => void;
  onPlace: (place: Place) => void;
}): JSX.Element {
  const [near, setNear] = useState(true);
  const frame = useRef<HTMLDivElement>(null);
  const zoomed = zoomable && near;

  // Start in the middle of the country.
  useEffect(() => {
    const el = frame.current;
    if (!el || !zoomed) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [zoomed]);

  // Bring something that can be tapped into view.
  useEffect(() => {
    const el = frame.current;
    if (!el || !zoomed) return;
    const view = el.getBoundingClientRect();
    const spots = [...el.querySelectorAll('.target')].map((t) => {
      const r = (t.querySelector('.tag, .target-ring') ?? t).getBoundingClientRect();
      return { x: r.x + r.width / 2 - view.x, y: r.y + r.height / 2 - view.y };
    });
    const [w, h] = [view.width, view.height];
    if (spots.length === 0 || spots.some(({ x, y }) => x > 20 && x < w - 20 && y > 20 && y < h - 20)) return;
    const far = (s: { x: number; y: number }): number => Math.hypot(s.x - w / 2, s.y - h / 2);
    const nearest = spots.reduce((a, b) => (far(b) < far(a) ? b : a));
    el.scrollBy({ left: nearest.x - w / 2, top: nearest.y - h / 2, behavior: 'smooth' });
  }, [targets, zoomed]);

  return (
    <div className="board-wrap">
      <div className={zoomed ? 'board near' : 'board'} ref={frame}>
        <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} data-testid="board">
          <Scenery />
          <Routes state={state} targets={targets} recent={recent} />
          <MarketArt state={state} />
          {PLACES.map((place) => (
            <Town
              key={place}
              state={state}
              place={place}
              targets={targets}
              recent={recent}
              onSpace={onSpace}
              onMerchant={onMerchant}
              onPlace={onPlace}
            />
          ))}
          <RouteMarks state={state} targets={targets} onRoute={onRoute} />
        </svg>
      </div>
      {zoomable && (
        <button className="zoom" onClick={() => setNear(!near)} data-testid="zoom">
          {near ? 'Whole map' : 'Zoom in'}
        </button>
      )}
    </div>
  );
}

