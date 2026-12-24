import { useState } from 'react';
import type { JSX } from 'react';
import type { StartProps } from '../../../shared/ui/gameUi';
import { OnlineStart } from '../../../shared/ui/online/OnlineStart';
import type { PlayerConfig } from '../engine/types';
import { BOT_NAMES } from '../bots/names';
import { SeatsPreview, StartFrame } from './StartFrame';

export function NewGame({
  onStart,
  canResume,
  onResume,
  onOpenRoom,
}: StartProps): JSX.Element {
  const [friends, setFriends] = useState(false);
  const [bots, setBots] = useState(2);
  const [seedText, setSeedText] = useState('');
  const [name, setName] = useState('You');

  const playerCount = bots + 1;

  const start = (): void => {
    const seed =
      seedText.trim() === ''
        ? (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0
        : hashSeed(seedText.trim());
    const players: PlayerConfig[] = [
      { name: name.trim() || 'You', controller: 'human' },
      ...BOT_NAMES.slice(0, bots).map((bot) => ({ name: bot, controller: 'bot' as const })),
    ];
    onStart({ players, seed });
  };

  const kind = (
    <div className="segmented" role="group" aria-label="Who you play with">
      <button
        className={friends ? '' : 'active'}
        aria-pressed={!friends}
        onClick={() => setFriends(false)}
      >
        With bots
      </button>
      <button
        className={friends ? 'active' : ''}
        aria-pressed={friends}
        data-testid="with-friends"
        onClick={() => setFriends(true)}
      >
        With friends
      </button>
    </div>
  );

  if (friends) {
    return (
      <StartFrame>
        {kind}
        <OnlineStart game="tickingpost" onOpenRoom={onOpenRoom} />
        <Credits />
      </StartFrame>
    );
  }

  return (
    <StartFrame>
      {kind}
      <p>You all win or lose together: stop every cog in the parcel before the clock strikes midnight.</p>
      {canResume && (
        <button className="primary" onClick={onResume} data-testid="resume">
          Resume saved game
        </button>
      )}

      <div className="field">
        <span id="teammates">Teammates</span>
        <div className="segmented" data-testid="bot-count" role="group" aria-labelledby="teammates">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              className={bots === n ? 'active' : ''}
              aria-pressed={bots === n}
              data-testid={`bots-${n}`}
              onClick={() => setBots(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <SeatsPreview seats={playerCount} />

      <div className="pair">
        <label className="field">
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={12} />
        </label>
        <label className="field">
          <span>Game code (optional)</span>
          <input
            value={seedText}
            onChange={(e) => setSeedText(e.target.value)}
            placeholder="Random"
            data-testid="seed-input"
          />
        </label>
      </div>

      <button className={canResume ? '' : 'primary'} onClick={start} data-testid="start-game">
        {canResume ? 'Start a new game instead' : 'Start game'}
      </button>
      <Credits />
    </StartFrame>
  );
}

function Credits(): JSX.Element {
  return (
    <p className="buildstamp">
      <span data-testid="build-stamp">
        v{__APP_VERSION__} · build {__BUILD_ID__}
      </span>
      <br />
      Icons by Lorc, Delapouite and contributors,{' '}
      <a href="https://game-icons.net" target="_blank" rel="noreferrer">
        game-icons.net
      </a>{' '}
      (
      <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
        CC BY 3.0
      </a>
      )
    </p>
  );
}

function hashSeed(text: string): number {
  const n = Number(text);
  if (Number.isFinite(n) && Number.isInteger(n)) return n >>> 0;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
