// Who is playing, in turn order, and how they are doing.

import type { JSX } from 'react';
import type { SeatView } from 'gato-manoso-template/online/protocol';
import { incomeLevel } from '../engine/data';
import type { GameState } from '../engine/types';
import { Icon } from './art/Icon';
import { colorOf, signed } from './looks';

export const nameOf = (state: GameState, player: number): string =>
  state.config.players[player]?.name ?? 'Player';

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
      {state.order.map((i, place) => {
        const p = state.players[i];
        if (!p) return null;
        const name = nameOf(state, i);
        const acting = state.chooser === i && state.phase !== 'over';
        const seat = seats?.[i];
        const away = seat && !seat.online ? (seat.standIn ? 'bot plays' : 'away') : null;
        const income = incomeLevel(p.income);
        return (
          <button
            key={i}
            className={acting ? 'player acting' : 'player'}
            style={{ borderColor: colorOf(i) }}
            onClick={() => onOpen(i)}
            data-testid={`player-${i}`}
            aria-label={`${name}: ${p.vp} points, £${p.money}, income ${income}. Details`}
          >
            <span className="player-place" style={{ background: colorOf(i) }}>
              {place + 1}
            </span>
            <span className="player-name" style={{ color: colorOf(i) }}>
              {name}
              {i === human && name !== 'You' ? ' (you)' : ''}
              {away && <span className="player-away">{away}</span>}
            </span>
            <span className="player-points">
              {p.vp}
              <Icon id="laurels" />
            </span>
            <span className="stats">
              <span title="Money">
                <Icon id="coins" className="gold" /> £{p.money}
              </span>
              <span title="Income each round">
                <Icon id="income" /> {signed(income)}
              </span>
              {p.spent > 0 && <span className="spent" title="Spent this round; the least goes first next">spent £{p.spent}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
