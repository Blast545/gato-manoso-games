import { useState } from 'react';
import type { JSX } from 'react';
import type { GameConfig, PlayerConfig } from '../engine/types';
import { mapForPlayerCount } from '../engine/maps';
import { BOT_NAMES } from '../bots/names';
import { OnlineStart } from './online/OnlineStart';
import { MapChoice, StartFrame } from './StartFrame';

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th'];
export function NewGame({
  onStart,
  canResume,
  onResume,
  onOpenRoom,
}: {
  onStart: (config: GameConfig) => void;
  canResume: boolean;
  onResume: () => void;
  /** Go to an online game, taking a seat under this name if given. */
  onOpenRoom: (code: string, joinAs: string | null) => void;
}): JSX.Element {
  const [friends, setFriends] = useState(false);
  const [bots, setBots] = useState(2);
  const [seat, setSeat] = useState<number | 'random'>(0);
  const [seedText, setSeedText] = useState('');
  const [name, setName] = useState('You');

  const playerCount = bots + 1;
  const chosenSeat = seat === 'random' ? seat : Math.min(seat, playerCount - 1);
  const map = mapForPlayerCount(playerCount);

  const start = (): void => {
    const seed =
      seedText.trim() === ''
        ? (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0
        : hashSeed(seedText.trim());
    const humanSeat =
      chosenSeat === 'random' ? Math.floor(Math.random() * playerCount) : chosenSeat;
    const players: PlayerConfig[] = [];
    for (let i = 0; i < playerCount; i++) {
      if (i === humanSeat) {
        players.push({ name: name.trim() || 'You', controller: 'human' as const });
      } else {
        players.push({
          name: BOT_NAMES[players.filter((p) => p.controller === 'bot').length] ?? 'Bot',
          controller: 'bot' as const,
        });
      }
    }
    onStart({ players, seed });
  };

  const kind = (
    <div className="segmented" role="group" aria-label="Who you play with">
      <button
        className={friends ? '' : 'active'}
        aria-pressed={!friends}
        onClick={() => setFriends(false)}
      >
        Against bots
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
        <OnlineStart onOpenRoom={onOpenRoom} />
        <Credits />
      </StartFrame>
    );
  }

  return (
    <StartFrame>
      {kind}
      {canResume && (
        <button className="primary" onClick={onResume} data-testid="resume">
          Resume saved game
        </button>
      )}

      <div className="field">
        <span id="opponents">Opponents</span>
        <div className="segmented" data-testid="bot-count" role="group" aria-labelledby="opponents">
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

      <MapChoice map={map} />

      <div className="field">
        <span id="seat">When you play</span>
        <div className="segmented seats" role="group" aria-labelledby="seat">
          {Array.from({ length: playerCount }, (_, i) => (
            <button
              key={i}
              className={chosenSeat === i ? 'active' : ''}
              aria-pressed={chosenSeat === i}
              onClick={() => setSeat(i)}
            >
              {ORDINALS[i]}
            </button>
          ))}
          <button
            className={chosenSeat === 'random' ? 'active' : ''}
            aria-pressed={chosenSeat === 'random'}
            data-testid="seat-random"
            onClick={() => setSeat('random')}
          >
            Random
          </button>
        </div>
      </div>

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
