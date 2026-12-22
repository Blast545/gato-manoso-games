// Plain-language description of one region: what it is, who is there, what
// protects it, and what it would take to conquer.

import type { JSX } from 'react';
import { MARKERS, RACES, TERRAIN_NAMES } from '../engine/data';
import type { GameMap } from '../engine/maps';
import type { GameState } from '../engine/types';
import { Creature } from './art/creatures';
import { Icon } from './art/Icon';
import { SCENERY } from './art/scenery';
import {
  FIGURE_HELP,
  MARKER_HELP,
  PLAYER_COLORS,
  TERRAIN_FILL,
  TERRAIN_HELP,
  regionLabel,
} from './glyphs';
import { RaceBadge } from './Players';
import type { Terrain } from '../engine/data';

export function TerrainSwatch({ terrain }: { terrain: Terrain }): JSX.Element {
  return (
    <svg className="swatch" viewBox="-20 -20 40 40" aria-hidden="true">
      <rect x={-20} y={-20} width={40} height={40} fill={TERRAIN_FILL[terrain]} />
      {SCENERY[terrain]}
    </svg>
  );
}

export function RegionCard({
  state,
  map,
  region,
  verdict,
  onClose,
}: {
  state: GameState;
  map: GameMap;
  region: number;
  /** What the human can do here right now, already worded. */
  verdict: string | null;
  onClose?: () => void;
}): JSX.Element {
  const mr = map.regions[region] as GameMap['regions'][number];
  const rs = state.regions[region] as GameState['regions'][number];
  const owner = rs.owner !== null ? state.config.players[rs.owner]?.name : null;
  return (
    <section className="region-card" aria-label="region details">
      <header>
        <TerrainSwatch terrain={mr.terrain} />
        <div>
          <h4>{TERRAIN_NAMES[mr.terrain]}</h4>
          <span className="muted">Region {regionLabel(region)}</span>
        </div>
        {onClose && (
          <button className="ghost" onClick={onClose} aria-label="close region details">
            ✕
          </button>
        )}
      </header>
      {verdict && <p className="verdict">{verdict}</p>}
      {rs.race && rs.owner !== null && rs.tokens > 0 && (
        <div className="fact">
          <RaceBadge race={rs.race} color={PLAYER_COLORS[rs.owner] ?? '#999'} declined={rs.inDecline} />
          <span>
            <b>
              {rs.tokens} {RACES[rs.race].name}
            </b>{' '}
            {rs.inDecline ? 'in decline, ' : ''}held by {owner}
          </span>
        </div>
      )}
      {rs.monsters > 0 && (
        <div className="fact">
          <span className="fact-art">
            <Creature id="monster" />
          </span>
          <span>
            <b>{rs.monsters} monsters</b> guard a hidden place or relic. Each adds 1 to the cost.
          </span>
        </div>
      )}
      {rs.markers.map((m) => (
        <div className="fact" key={m}>
          <span className="fact-art marker">
            <Icon id={m} />
          </span>
          <span>
            <b>{MARKERS[m].name}.</b> {MARKER_HELP[m]}
          </span>
        </div>
      ))}
      {rs.figures.map((f) => (
        <div className="fact" key={f.kind}>
          <span className="fact-art">
            <Creature id={`figure-${f.kind}`} />
          </span>
          <span>{FIGURE_HELP[f.kind]}</span>
        </div>
      ))}
      {rs.armors > 0 && (
        <div className="fact">
          <span className="fact-art">
            <Icon id="shield" />
          </span>
          <span>
            <b>
              {rs.armors} mushroom {rs.armors === 1 ? 'armor' : 'armors'}.
            </b>{' '}
            +1 defense each.
          </span>
        </div>
      )}
      <p className="muted">{TERRAIN_HELP[mr.terrain]}</p>
    </section>
  );
}

const KEY_ORDER: Terrain[] = ['mine', 'mushroom', 'crystal', 'mud', 'blackMountain', 'river'];

/** Shown while no region is pointed at. */
export function MapKey(): JSX.Element {
  return (
    <section className="map-key" aria-label="map key">
      <h4>Point at a region to read it</h4>
      <div className="key-grid">
        {KEY_ORDER.map((t) => (
          <span key={t}>
            <TerrainSwatch terrain={t} />
            {TERRAIN_NAMES[t]}
          </span>
        ))}
      </div>
    </section>
  );
}
