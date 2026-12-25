// Who is playing, what they command, and how they are doing.

import type { JSX } from 'react';
import { POWER_HELP, POWERS, RACE_HELP, RACES } from '../engine/data';
import type { PowerId, RaceId } from '../engine/data';
import { activeRegionIds, declinedRegionIds } from '../engine/queries';
import type { GameState } from '../engine/types';
import type { SeatView } from 'gato-manoso-template/online/protocol';
import { Creature } from './art/creatures';
import { Icon } from './art/Icon';
import { PLAYER_COLORS, PLAYER_TEXT } from './glyphs';

/** "Wise Cultists", the way the board game reads its combos aloud. */
export function comboName(race: RaceId, power: PowerId | null): string {
  return power ? `${POWERS[power].name} ${RACES[race].name}` : RACES[race].name;
}

export function RaceBadge({
  race,
  color,
  declined,
}: {
  race: RaceId | null;
  color: string;
  declined?: boolean;
}): JSX.Element {
  return (
    <span className={declined ? 'badge declined' : 'badge'} style={{ background: color }}>
      {race && <Creature id={`race-${race}`} />}
    </span>
  );
}

export function PlayersBar({
  state,
  human,
  seats,
  onOpen,
}: {
  state: GameState;
  human: number;
  /** Who is at the table, in an online game. */
  seats?: SeatView[] | undefined;
  onOpen: (player: number) => void;
}): JSX.Element {
  return (
    <div className="players">
      {state.players.map((p, i) => {
        const name = state.config.players[i]?.name ?? '';
        const acting = state.chooser === i && !state.gameOver;
        const color = PLAYER_COLORS[i] ?? '#999';
        const regions = activeRegionIds(state, i).length + declinedRegionIds(state, i).length;
        const seat = seats?.[i];
        const away = seat && !seat.online ? (seat.standIn ? 'bot plays' : 'away') : null;
        const showCoins = i === human || state.gameOver;
        return (
          <button
            key={i}
            className={acting ? 'player acting' : 'player'}
            style={{ borderColor: color }}
            onClick={() => onOpen(i)}
            aria-label={`${name}: details`}
          >
            <RaceBadge race={p.active?.race ?? null} color={color} />
            <span className="player-text">
              <span className="player-name" style={{ color: PLAYER_TEXT[i] }}>
                {name}
                {i === human && name !== 'You' ? ' (you)' : ''}
              </span>
              {away && <span className="player-away">{away}</span>}
              <span className="player-combo">
                {p.active ? comboName(p.active.race, p.active.power) : 'No active race'}
              </span>
              <span className="stats">
                <span className="stat" title="Coins">
                  <Icon id="coins" className="gold" />
                  {showCoins ? p.coins : '?'}
                </span>
                <span className="stat" title="Regions held">
                  <Icon id="regions" />
                  {regions}
                </span>
                <span className="stat" title="Troops in hand">
                  <Icon id="troops" />
                  {p.active?.hand ?? 0}
                </span>
              </span>
              {p.declined && (
                <span className="player-declined">
                  <Icon id="moon" /> {RACES[p.declined.race].name} in decline
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Full explanation of what a player commands; opened from their panel. */
export function PlayerDetails({ state, player }: { state: GameState; player: number }): JSX.Element {
  const p = state.players[player];
  const color = PLAYER_COLORS[player] ?? '#999';
  if (!p) return <></>;
  return (
    <div className="details">
      {p.active ? (
        <div className="detail-row">
          <RaceBadge race={p.active.race} color={color} />
          <div>
            <strong>{comboName(p.active.race, p.active.power)}</strong>
            <Abilities race={p.active.race} power={p.active.power} />
          </div>
        </div>
      ) : (
        <p>No active race. A new one is chosen at the start of the next turn.</p>
      )}
      {p.declined && (
        <div className="detail-row">
          <RaceBadge race={p.declined.race} color={color} declined />
          <div>
            <strong>{comboName(p.declined.race, p.declined.power)}, in decline</strong>
            <p>Still earns 1 coin per region, but no longer attacks.</p>
            {p.declined.power && <Abilities race={null} power={p.declined.power} />}
          </div>
        </div>
      )}
    </div>
  );
}

export function Abilities({
  race,
  power,
}: {
  race: RaceId | null;
  power: PowerId | null;
}): JSX.Element {
  return (
    <>
      {race && (
        <p className="ability">
          <span className="ability-icon">
            <Creature id={`race-${race}`} />
          </span>
          <span>
            <b>{RACES[race].name}.</b> {RACE_HELP[race]}
          </span>
        </p>
      )}
      {power && (
        <p className="ability">
          <span className="ability-icon">
            <Icon id={power} />
          </span>
          <span>
            <b>{POWERS[power].name}.</b> {POWER_HELP[power]}
          </span>
        </p>
      )}
    </>
  );
}
