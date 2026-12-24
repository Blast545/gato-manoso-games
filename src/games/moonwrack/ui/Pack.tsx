// The first choice: a wrecker, and three of eight curios to start with.

import { useState } from 'react';
import type { JSX } from 'react';
import { KEEP, cardOf } from '../engine/data';
import type { Action, Player } from '../engine/types';
import { CardTile } from './CardTile';

export function Pack({
  player,
  legal,
  onAct,
}: {
  player: Player;
  legal: Action[];
  onAct: (action: Action) => void;
}): JSX.Element {
  const [wrecker, setWrecker] = useState<string | null>(null);
  const [keep, setKeep] = useState<string[]>([]);
  const pack = legal.find(
    (a) => a.type === 'pack' && a.wrecker === wrecker && a.keep.length === keep.length && a.keep.every((id) => keep.includes(id)),
  );
  const toggle = (id: string): void =>
    setKeep((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id].slice(-KEEP)));
  return (
    <>
      <main className="stage">
        <div className="pack" data-testid="pack">
          <h2>Who are you tonight?</h2>
          <div className="tiles">
            {player.offers.map((id) => (
              <CardTile key={id} id={id} picked={wrecker === id} onOpen={setWrecker} />
            ))}
          </div>
          <h2>Choose {KEEP} curios to start with</h2>
          <p className="muted">The other five wait in your satchel. You draw one each hour.</p>
          <div className="tiles">
            {player.hand.map((id) => (
              <CardTile
                key={id}
                id={id}
                cost={cardOf(id).cost}
                points={cardOf(id).points ?? 0}
                picked={keep.includes(id)}
                onOpen={toggle}
              />
            ))}
          </div>
        </div>
      </main>
      <footer className="controls">
        <div className="prompt" data-testid="prompt">
          <div>
            <h2>Pack your satchel</h2>
            <p className="muted">
              {wrecker ? cardOf(wrecker).name : 'No wrecker chosen'}, {keep.length} of {KEEP} curios
            </p>
          </div>
          <button className="primary" disabled={!pack} onClick={() => pack && onAct(pack)} data-testid="set-out">
            Set out
          </button>
        </div>
      </footer>
    </>
  );
}
