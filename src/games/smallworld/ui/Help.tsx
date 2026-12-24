// Full-screen reference sheets for players new to the game: all races
// ("troops"), all special powers ("modifiers"), and the map legend
// (terrain colors + board icons).

import type { JSX, ReactNode } from 'react';
import {
  ALL_MARKERS,
  ALL_POWERS,
  ALL_RACES,
  MARKERS,
  POWER_HELP,
  POWERS,
  RACE_HELP,
  RACES,
  TERRAIN_NAMES,
} from '../engine/data';
import type { Terrain } from '../engine/data';
import type { FigureKind } from '../engine/types';
import { Creature } from './art/creatures';
import { Icon } from './art/Icon';
import { MonsterPiece, RaceTile } from './art/Token';
import { FIGURE_HELP, MARKER_HELP, PLAYER_COLORS, TERRAIN_HELP } from './glyphs';
import { TerrainSwatch } from './RegionCard';

export type HelpKind = 'races' | 'powers' | 'legend';

const TERRAIN_ORDER: Terrain[] = [
  'mine',
  'mushroom',
  'crystal',
  'mud',
  'blackMountain',
  'river',
  'chasm',
];

const FIGURE_ORDER: FigureKind[] = ['balrog', 'greatAncient', 'queen', 'ghost', 'volcano'];

const TITLES: Record<HelpKind, string> = {
  races: 'All races',
  powers: 'All special powers',
  legend: 'Every piece explained',
};

export function HelpSheet({
  kind,
  onClose,
}: {
  kind: HelpKind;
  onClose: () => void;
}): JSX.Element {
  return (
    <div className="rules" role="dialog" aria-label={`${kind} reference`}>
      <header className="topbar">
        <strong>{TITLES[kind]}</strong>
        <button className="ghost" onClick={onClose} aria-label="close help" data-testid="close-help">
          ✕
        </button>
      </header>
      <div className="rulesbody">
        {kind === 'races' && (
          <>
            <p className="muted">The number is how many troops the race brings on its own.</p>
            <div className="entries">
              {ALL_RACES.map((r) => (
                <Entry
                  key={r}
                  art={<Creature id={`race-${r}`} />}
                  name={RACES[r].name}
                  value={`${RACES[r].banner} troops`}
                >
                  {RACE_HELP[r]}
                </Entry>
              ))}
            </div>
          </>
        )}
        {kind === 'powers' && (
          <>
            <p className="muted">The number is how many troops the power adds to any race.</p>
            <div className="entries">
              {ALL_POWERS.map((p) => (
                <Entry key={p} art={<Icon id={p} />} name={POWERS[p].name} value={`+${POWERS[p].value} troops`}>
                  {POWER_HELP[p]}
                </Entry>
              ))}
            </div>
          </>
        )}
        {kind === 'legend' && <Legend />}
      </div>
    </div>
  );
}

function Entry({
  art,
  name,
  value,
  children,
}: {
  art: ReactNode;
  name: string;
  value?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="entry">
      <span className="entry-art">{art}</span>
      <div>
        <strong>{name}</strong> {value && <span className="entry-value">{value}</span>}
        <p>{children}</p>
      </div>
    </div>
  );
}

function Piece({ children }: { children: ReactNode }): JSX.Element {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      {children}
    </svg>
  );
}

function Legend(): JSX.Element {
  const color = PLAYER_COLORS[0] ?? '#999';
  return (
    <div data-testid="legend">
      <h2>Terrain</h2>
      <div className="entries">
        {TERRAIN_ORDER.map((t) => (
          <Entry key={t} art={<TerrainSwatch terrain={t} />} name={TERRAIN_NAMES[t]}>
            {TERRAIN_HELP[t]}
          </Entry>
        ))}
      </div>

      <h2>Troops and defense</h2>
      <div className="entries">
        <Entry
          art={
            <Piece>
              <RaceTile race="ogres" count={3} color={color} declined={false} />
            </Piece>
          }
          name="Troops"
        >
          The tile shows the race, its color is the player, and the number is how many troops defend
          the region. Each one adds 1 to the cost of conquering it.
        </Entry>
        <Entry
          art={
            <Piece>
              <RaceTile race="ogres" count={1} color={color} declined />
            </Piece>
          }
          name="Race in decline"
        >
          A gray tile with a moon. It still earns 1 coin per region but no longer attacks.
        </Entry>
        <Entry
          art={
            <Piece>
              <MonsterPiece count={2} />
            </Piece>
          }
          name="Monsters"
        >
          They guard a hidden place or relic, and each adds 1 to the cost. Conquer the region to
          reveal and claim it.
        </Entry>
        <Entry art={<Icon id="shield" />} name="Mushroom Armor">
          From the Shield power: +1 defense each.
        </Entry>
        <Entry art={<Icon id="hammer" />} name="Silver Hammers">
          Iron Dwarves pay for conquests with them. They add no defense.
        </Entry>
      </div>

      <h2>Figures</h2>
      <div className="entries">
        {FIGURE_ORDER.map((f) => {
          const [name, text] = FIGURE_HELP[f].split(' — ');
          return (
            <Entry key={f} art={<Creature id={`figure-${f}`} />} name={name ?? f}>
              {text && text.charAt(0).toUpperCase() + text.slice(1)}
            </Entry>
          );
        })}
      </div>

      <h2>Popular Places and Righteous Relics</h2>
      <p className="muted">
        Whoever holds the region gets the power. Places never move; relics can travel when used.
      </p>
      <div className="entries">
        {ALL_MARKERS.map((m) => (
          <Entry
            key={m}
            art={
              <span className={MARKERS[m].kind === 'place' ? 'marker' : 'marker relic'}>
                <Icon id={m} />
              </span>
            }
            name={MARKERS[m].name}
            value={MARKERS[m].kind === 'place' ? 'Place' : 'Relic'}
          >
            {MARKER_HELP[m]}
          </Entry>
        ))}
      </div>
    </div>
  );
}
