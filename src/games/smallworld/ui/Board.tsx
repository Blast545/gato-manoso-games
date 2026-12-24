// The illustrated map. Pure presentation: taps and hovers are forwarded to the
// Game screen, which decides what (if anything) they mean.

import { memo } from 'react';
import type { JSX } from 'react';
import { MARKERS } from '../engine/data';
import type { GameMap } from '../engine/maps';
import type { GameState, RegionState } from '../engine/types';
import { CreatureAt, IconAt, MarkerPiece, MonsterPiece, RaceTile } from './art/Token';
import { SCENERY } from './art/scenery';
import { PLAYER_COLORS, TERRAIN_FILL, regionLabel } from './glyphs';
import { CELL, MARGIN, mapShape } from './mapGeometry';
import type { MapShape, Point } from './mapGeometry';

const INK = '#1c1411';

/** The small tag on a region: what it costs, or its number while redeploying. */
export type RegionTag =
  | { kind: 'cost'; value: number }
  | { kind: 'roll'; value: number }
  | { kind: 'swap' }
  | { kind: 'number'; value: number };

export interface BoardProps {
  map: GameMap;
  state: GameState;
  tall: boolean;
  highlights: Set<number>;
  tags: Map<number, RegionTag>;
  /** Regions that just changed: pulsed so bot moves can be followed. */
  recent: Set<number>;
  /** Region pointed at, on the map or from the log. */
  focus: number | null;
  onTapRegion: (regionId: number) => void;
  onHoverRegion: (regionId: number | null) => void;
}

export function Board({
  map,
  state,
  tall,
  highlights,
  tags,
  recent,
  focus,
  onTapRegion,
  onHoverRegion,
}: BoardProps): JSX.Element {
  const shape = mapShape(map, tall);
  const regions = map.regions.map((region) => ({
    region,
    rs: state.regions[region.id] as RegionState,
    art: shape.regions[region.id] as MapShape['regions'][number],
  }));
  return (
    <svg
      className="board"
      viewBox={`${-MARGIN} ${-MARGIN} ${shape.width + 2 * MARGIN} ${shape.height + 2 * MARGIN}`}
      role="group"
      aria-label="game board"
      data-testid="board"
      onPointerLeave={() => onHoverRegion(null)}
    >
      <Terrain map={map} tall={tall} />

      {/* who holds what: a band of the owner's colour just inside the border */}
      {regions.map(({ region, rs, art }) =>
        rs.owner !== null && rs.tokens > 0 ? (
          <path
            key={region.id}
            d={art.path}
            clipPath={`url(#clip-${region.id})`}
            fill={PLAYER_COLORS[rs.owner]}
            fillOpacity={rs.inDecline ? 0.08 : 0.22}
            stroke={PLAYER_COLORS[rs.owner]}
            strokeWidth={rs.inDecline ? 6 : 9}
            strokeDasharray={rs.inDecline ? '7 6' : undefined}
          />
        ) : null,
      )}

      {highlights.size > 0 &&
        regions
          .filter(({ region }) => !highlights.has(region.id))
          .map(({ region, art }) => <path key={region.id} d={art.path} fill="#0d1a1f" opacity={0.36} />)}

      {regions.map(({ region, art }) => (
        <path key={region.id} d={art.path} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      ))}
      {regions
        .filter(({ region }) => highlights.has(region.id))
        .map(({ region, art }) => (
          <g key={region.id} className="target">
            <path d={art.path} fill="none" stroke={INK} strokeWidth={6.5} strokeLinejoin="round" />
            <path className="target-glow" d={art.path} stroke="#fff3c4" strokeWidth={3.4} strokeLinejoin="round" />
          </g>
        ))}
      {regions
        .filter(({ region }) => recent.has(region.id))
        .map(({ region, rs, art }) => (
          <path
            key={`${region.id}:${rs.owner}:${rs.tokens}`}
            className="recent"
            d={art.path}
            fill="none"
            stroke="#fff"
            strokeWidth={5}
            strokeLinejoin="round"
          />
        ))}
      {focus !== null && shape.regions[focus] && (
        <path
          d={shape.regions[focus].path}
          fill="#fff"
          fillOpacity={0.14}
          stroke="#fff"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}

      {regions.map(({ region, rs, art }) => (
        <Pieces key={region.id} rs={rs} anchor={art.anchor} slots={art.slots} tag={tags.get(region.id)} />
      ))}

      {/* touch layer, on top of everything */}
      {regions.map(({ region, art }) => (
        <g
          key={region.id}
          className={highlights.has(region.id) ? 'hit live' : 'hit'}
          onClick={() => onTapRegion(region.id)}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') onHoverRegion(region.id);
          }}
          data-testid={`region-${region.id}`}
          data-hl={highlights.has(region.id) ? '1' : undefined}
        >
          <path d={art.path} fill="transparent" />
          {/* Guaranteed to sit inside the (possibly concave) region, giving
              tests and assistive tech a stable tap point. */}
          <rect
            className="tap"
            x={art.anchor.x - 12}
            y={art.anchor.y - 12}
            width={24}
            height={24}
            fill="transparent"
          />
        </g>
      ))}
    </svg>
  );
}

/** Ground and scenery never change during a game, so they render once. */
export const Terrain = memo(function Terrain({
  map,
  tall,
}: {
  map: GameMap;
  tall: boolean;
}): JSX.Element {
  const shape = mapShape(map, tall);
  const paths = shape.regions.map((r) => r.path);
  return (
    <g>
      <defs>
        {paths.map((d, i) => (
          <clipPath id={`clip-${i}`} key={i}>
            <path d={d} />
          </clipPath>
        ))}
        <pattern id="grain" width={22} height={22} patternUnits="userSpaceOnUse">
          <path
            d="M3 5h3M14 3h2M9 12h4M19 10h2M2 17h2M15 19h4"
            stroke="#000"
            strokeWidth={1.3}
            strokeLinecap="round"
            opacity={0.13}
          />
          <path
            d="M5 9h2M17 15h3M10 20h2M11 6h2"
            stroke="#fff"
            strokeWidth={1.3}
            strokeLinecap="round"
            opacity={0.16}
          />
        </pattern>
      </defs>
      {/* the slab of rock the caverns are carved into */}
      <g strokeLinejoin="round">
        <g transform="translate(0 6)" stroke="#080c0e" strokeWidth={20} fill="#080c0e">
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g stroke="#4a3b33" strokeWidth={18}>
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g stroke="#8a7160" strokeWidth={11}>
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </g>
      {map.regions.map((region) => {
        const art = shape.regions[region.id] as MapShape['regions'][number];
        const scenery = SCENERY[region.terrain];
        const spots = art.slots.length > 0 ? art.slots : [art.anchor];
        const chasm = region.terrain === 'chasm';
        return (
          <g key={region.id} clipPath={`url(#clip-${region.id})`}>
            <path d={art.path} fill={TERRAIN_FILL[region.terrain]} />
            {!chasm && <path d={art.path} fill="url(#grain)" />}
            {/* light catches the lower lip, shade falls from the upper one */}
            <path
              d={art.path}
              fill="none"
              stroke={chasm ? '#5a2a1c' : '#000'}
              strokeWidth={9}
              opacity={chasm ? 0.8 : 0.24}
              transform="translate(0 2)"
            />
            <path d={art.path} fill="none" stroke="#fff" strokeWidth={5} opacity={0.2} transform="translate(0 -2)" />
            {scenery &&
              spots.map((p, i) => (
                <g key={i} transform={`translate(${p.x} ${p.y}) scale(${i % 2 === 0 ? 0.92 : 0.78})`}>
                  {scenery}
                </g>
              ))}
            {region.volcanoSymbol && (
              <CreatureAt id="figure-volcano" x={art.anchor.x} y={art.anchor.y} size={27} />
            )}
          </g>
        );
      })}
    </g>
  );
});

/** Everything standing in one region, laid out so nothing overlaps the count. */
function Pieces({
  rs,
  anchor,
  slots,
  tag,
}: {
  rs: RegionState;
  anchor: Point;
  slots: Point[];
  tag: RegionTag | undefined;
}): JSX.Element {
  const extras: JSX.Element[] = [
    ...rs.figures.map((f) => <CreatureAt key={f.kind} id={`figure-${f.kind}`} x={0} y={0} size={28} />),
    ...rs.markers.map((m) => <MarkerPiece key={m} id={m} kind={MARKERS[m].kind} />),
  ];
  const occupied = rs.tokens > 0 && rs.race !== null && rs.owner !== null;
  const main = occupied || rs.monsters > 0;
  // With nobody home, the first extra takes the centre spot.
  const spots = main ? slots : [anchor, ...slots];
  const place = (i: number): Point =>
    spots[i] ?? { x: anchor.x + (i % 2 === 0 ? -1 : 1) * CELL * 0.4, y: anchor.y - CELL * 0.36 };
  const crowded = main || extras.length > 0;

  return (
    <g className="pieces">
      {extras.map((piece, i) => {
        const p = place(i);
        return (
          <g key={i} transform={`translate(${p.x} ${p.y}) scale(1.08)`}>
            {piece}
          </g>
        );
      })}
      {main && (
        <g transform={`translate(${anchor.x} ${anchor.y}) scale(1.14)`}>
          <g className="drop" key={`${rs.owner}:${rs.race}:${rs.tokens}:${rs.monsters}`}>
            {occupied ? (
              <RaceTile
                race={rs.race as NonNullable<RegionState['race']>}
                count={rs.tokens}
                color={PLAYER_COLORS[rs.owner as number] ?? '#999'}
                declined={rs.inDecline}
              />
            ) : (
              <MonsterPiece count={rs.monsters} />
            )}
          </g>
          {rs.armors > 0 && <SideChip x={-12} y={12} icon="shield" n={rs.armors} />}
          {rs.hammers > 0 && <SideChip x={-12} y={rs.armors > 0 ? 0 : 12} icon="hammer" n={rs.hammers} />}
        </g>
      )}
      {tag && <Tag tag={tag} x={anchor.x} y={anchor.y - (crowded && main ? 20 : 0)} large={!crowded} />}
    </g>
  );
}

function SideChip({
  x,
  y,
  icon,
  n,
}: {
  x: number;
  y: number;
  icon: 'shield' | 'hammer';
  n: number;
}): JSX.Element {
  return (
    <g>
      <rect x={x - 9} y={y - 5.5} width={18} height={11} rx={5.5} fill="#e9eef5" stroke={INK} strokeWidth={1.2} />
      <IconAt id={icon} x={x - 4} y={y} size={8.5} fill={INK} />
      <text className="piece-num" x={x + 4} y={y + 3.2} fontSize={9} fill={INK}>
        {n}
      </text>
    </g>
  );
}

function Tag({
  tag,
  x,
  y,
  large,
}: {
  tag: RegionTag;
  x: number;
  y: number;
  large: boolean;
}): JSX.Element {
  if (tag.kind === 'number') {
    return (
      <text className="piece-num region-num" x={x} y={y + 2} fontSize={10}>
        {regionLabel(tag.value)}
      </text>
    );
  }
  const s = large ? 1.25 : 1;
  const fill = tag.kind === 'cost' ? '#ffd04a' : tag.kind === 'roll' ? '#fff6e0' : '#b9f2df';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-12} y={-7} width={24} height={14} rx={7} fill={fill} stroke={INK} strokeWidth={1.6} />
      <IconAt
        id={tag.kind === 'roll' ? 'dice' : tag.kind === 'swap' ? 'vampire' : 'troops'}
        x={tag.kind === 'swap' ? 0 : -5}
        y={0}
        size={9.5}
        fill={INK}
      />
      {tag.kind !== 'swap' && (
        <text className="piece-num" x={5} y={4} fontSize={11.5} fill={INK}>
          {tag.value}
          {tag.kind === 'roll' ? '+' : ''}
        </text>
      )}
    </g>
  );
}

/** The bare map, for the new-game screen. */
export function MapPreview({ map }: { map: GameMap }): JSX.Element {
  const shape = mapShape(map, false);
  return (
    <svg
      className="map-preview"
      viewBox={`${-MARGIN} ${-MARGIN} ${shape.width + 2 * MARGIN} ${shape.height + 2 * MARGIN}`}
      role="img"
      aria-label={`map for ${map.playerCount} players`}
    >
      <Terrain map={map} tall={false} />
    </svg>
  );
}
