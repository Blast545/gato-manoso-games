// Who is playing, and whose land is in view.

import type { JSX } from 'react';
import type { SeatView } from 'gato-manoso-template/online/protocol';
import type { Score } from '../engine/scoring';
import type { GameState } from '../engine/types';
import { Firefly } from './art/Hexes';
import { MiniLand } from './Board';
import { colorOf, count } from './looks';

export const nameOf = (state: GameState, player: number): string =>
  state.config.players[player]?.name ?? 'Player';

export function PlayersBar({
  state,
  scores,
  human,
  viewed,
  seats,
  onView,
}: {
  state: GameState;
  scores: Score[];
  human: number;
  viewed: number;
  /** Who is at the table, in an online game. */
  seats?: SeatView[] | undefined;
  onView: (player: number) => void;
}): JSX.Element {
  return (
    <div className="players">
      {state.players.map((_, k) => {
        const i = (state.first + k) % state.players.length;
        const p = state.players[i];
        if (!p) return null;
        const name = nameOf(state, i);
        const total = scores[i]?.total ?? 0;
        const acting = state.chooser === i && state.phase !== 'over';
        const seat = seats?.[i];
        const away = seat && !seat.online ? (seat.standIn ? 'bot plays' : 'away') : null;
        return (
          <button
            key={i}
            className={`player${acting ? ' acting' : ''}${viewed === i ? ' viewed' : ''}`}
            onClick={() => onView(i)}
            aria-pressed={viewed === i}
            aria-label={`${name}: ${count(total, 'point')}, ${p.fireflies} ${p.fireflies === 1 ? 'firefly' : 'fireflies'}. Show the land`}
            data-testid={`player-${i}`}
          >
            <MiniLand land={p.land} />
            <span className="player-name" style={{ color: colorOf(i) }}>
              {name}
              {i === human && name !== 'You' ? ' (you)' : ''}
              {away && <span className="player-away">{away}</span>}
            </span>
            <span className="player-stats">
              <b>{total}</b>
              <span>
                <Firefly />
                {p.fireflies}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
