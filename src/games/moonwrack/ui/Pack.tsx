// Before the first hour: draft eight curios, a packet at a time, then choose
// one of two wreckers.

import { useState } from 'react';
import type { JSX } from 'react';
import { OPENING_HAND, PACK_SIZE, cardOf } from '../engine/data';
import type { Action, Player } from '../engine/types';
import { CardTile } from './CardTile';

export function Pack({
  player,
  legal,
  waiting,
  onAct,
}: {
  player: Player;
  legal: Action[];
  /** Shown instead of the buttons while others choose. */
  waiting: JSX.Element | null;
  onAct: (action: Action) => void;
}): JSX.Element {
  const [picked, setPicked] = useState<string | null>(null);
  const action = legal.find((a) => (a.type === 'pick' ? a.card : a.type === 'pack' && a.wrecker) === picked);
  const drafting = player.packet.length > 0;
  const curio = (id: string, onOpen?: (id: string) => void): JSX.Element => (
    <CardTile
      key={id}
      id={id}
      cost={cardOf(id).cost}
      points={cardOf(id).points ?? 0}
      picked={picked === id}
      onOpen={onOpen}
    />
  );
  const wreckers = (
    <>
      <h2>{drafting ? 'You will be one of these' : 'Who are you tonight?'}</h2>
      <div className="tiles two">
        {player.offers.map((id) => (
          <CardTile key={id} id={id} picked={picked === id} onOpen={drafting ? undefined : setPicked} />
        ))}
      </div>
    </>
  );
  return (
    <>
      <main className="stage">
        <div className="pack" data-testid="pack">
          {drafting ? (
            <>
              <h2>Keep one of these</h2>
              <p className="muted">The rest go to {player.hand.length < PACK_SIZE / 2 ? 'the next' : 'the previous'} player.</p>
              <div className={waiting ? 'tiles passing' : 'tiles'} data-testid="packet">
                {player.packet.map((id) => curio(id, setPicked))}
              </div>
            </>
          ) : (
            player.offers.length > 0 && wreckers
          )}
          {player.hand.length > 0 && player.offers.length > 0 && (
            <>
              <h2>Your curios</h2>
              <div className="tiles">{player.hand.map((id) => curio(id))}</div>
            </>
          )}
          {drafting && wreckers}
        </div>
      </main>
      <footer className="controls">
        {waiting ?? (
          <div className="prompt" data-testid="prompt">
            <div>
              <h2>{drafting ? `Curio ${player.hand.length + 1} of ${PACK_SIZE}` : 'Pack your satchel'}</h2>
              <p className="muted">
                {picked
                  ? cardOf(picked).name
                  : drafting
                    ? 'Tap the one you want'
                    : `Then you draw ${OPENING_HAND} of your ${PACK_SIZE} curios`}
              </p>
            </div>
            <button className="primary" disabled={!action} onClick={() => action && onAct(action)} data-testid="set-out">
              {drafting ? 'Keep it' : 'Set out'}
            </button>
          </div>
        )}
      </footer>
    </>
  );
}
