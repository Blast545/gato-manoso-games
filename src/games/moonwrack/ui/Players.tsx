// Who is playing, how close they are to the goal and what they hold.

import type { JSX } from 'react';
import type { SeatView } from 'gato-manoso-template/online/protocol';
import { ESSENCES, GOAL } from '../engine/data';
import { isPacking, pointsOf, sizeOf } from '../engine/queries';
import type { GameState, Purse } from '../engine/types';
import { EssenceIcon } from './art/Essence';
import { colorOf } from './art/palette';
import { WreckerArt } from './art/Wreckers';
import { useWide } from 'gato-manoso-template/ui/useWide';

export const nameOf = (state: GameState, player: number): string =>
  state.config.players[player]?.name ?? 'Player';

export function PurseRow({ purse }: { purse: Purse }): JSX.Element {
  return (
    <span className="purse">
      {ESSENCES.map((e) => (
        <span key={e} className={purse[e] === 0 ? 'none' : ''} title={e}>
          <EssenceIcon id={e} />
          {/* A new key plays the little jump again. */}
          <b key={purse[e]}>{purse[e]}</b>
        </span>
      ))}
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
  const wide = useWide();
  const hidden = isPacking(state);
  return (
    <div className="players">
      {state.players.map((p, i) => {
        const name = nameOf(state, i);
        const points = pointsOf(state, i);
        const seat = seats?.[i];
        const away = seat && !seat.online ? (seat.standIn ? 'bot plays' : 'away') : null;
        const acting = state.chooser === i && state.phase !== 'over';
        const status = away ?? (state.nextLead === i ? 'first away, +1' : p.retired ? 'retired' : null);
        return (
          <button
            key={i}
            className={['player', acting && 'acting', p.retired && 'retired'].filter(Boolean).join(' ')}
            style={{ borderColor: colorOf(i) }}
            onClick={() => onOpen(i)}
            data-testid={`player-${i}`}
            aria-label={`${name}: ${points} of ${GOAL} points, ${p.hand.length} curios in hand. Details`}
          >
            <span className="player-face">
              {p.wrecker && !(hidden && i !== human) && <WreckerArt id={p.wrecker} />}
            </span>
            <span className="player-name" style={{ color: colorOf(i) }}>
              {name}
              {i === human && name !== 'You' ? ' (you)' : ''}
            </span>
            {(status !== null || !wide) && (
              <span className="player-status">{status ?? `${sizeOf(p.purse)} essences`}</span>
            )}
            <span className="player-points">
              {points}
              <small>/{GOAL}</small>
            </span>
            <span className="player-track" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (points / GOAL) * 100)}%`, background: colorOf(i) }} />
            </span>
            {wide && <PurseRow purse={p.purse} />}
          </button>
        );
      })}
    </div>
  );
}
