// The main page: every game on the site, and a way into a friend's game when
// all you have is its code.

import { useState } from 'react';
import type { JSX } from 'react';
import { GAME_IDS, GAMES, UPCOMING, gamePath, isGameId } from '../shared/catalog';
import type { GameId } from '../shared/catalog';
import { CODE_LENGTH, readCode } from '../shared/online/protocol';
import { lastRoom } from '../shared/ui/online/memory';
import { COVERS } from './covers';

const UPCOMING_IDS = Object.keys(UPCOMING) as (keyof typeof UPCOMING)[];

function hasSavedGame(game: GameId): boolean {
  try {
    return localStorage.getItem(GAMES[game].saveKey) !== null;
  } catch {
    return false;
  }
}

export function Home(): JSX.Element {
  return (
    <div className="home">
      <header className="home-head">
        <h1>Gato Mañoso Games</h1>
      </header>
      <main className="shelf">
        {GAME_IDS.map((id) => (
          <Poster key={id} id={id} />
        ))}
        {UPCOMING_IDS.map((id) => (
          <UpcomingPoster key={id} id={id} />
        ))}
      </main>
      <JoinByCode />
    </div>
  );
}

function Poster({ id }: { id: GameId }): JSX.Element {
  const { Cover, CoverTitle } = COVERS[id];
  const { title, blurb, players } = GAMES[id];
  const room = lastRoom(id);
  const action = hasSavedGame(id) ? 'Continue your game' : 'Play';
  return (
    <article className="poster" data-testid={`game-${id}`}>
      <div className="poster-art">
        <Cover />
        <h2>
          <CoverTitle />
        </h2>
      </div>
      <div className="poster-text">
        <p>{blurb}</p>
        <p className="muted">{players}, with friends or against bots</p>
        <div className="poster-actions">
          {/* The whole poster is this link's tap target. */}
          <a className="button primary" href={gamePath(id)} aria-label={`${action}: ${title}`}>
            {action}
          </a>
          {room && (
            <a className="button" href={gamePath(id, room)}>
              Online game {room}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function UpcomingPoster({ id }: { id: keyof typeof UPCOMING }): JSX.Element {
  const { Cover, CoverTitle } = COVERS[id];
  const { blurb, players } = UPCOMING[id];
  return (
    <article className="poster upcoming" data-testid={`game-${id}`}>
      <div className="poster-art">
        <Cover />
        <h2>
          <CoverTitle />
        </h2>
      </div>
      <div className="poster-text">
        <p>{blurb}</p>
        <p className="muted">{players}</p>
        <p className="poster-actions">
          <strong>Still being built</strong>
        </p>
      </div>
    </article>
  );
}

type Problem = 'unknown' | 'unreachable';

function JoinByCode(): JSX.Element {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const code = readCode(text);

  const join = async (room: string): Promise<void> => {
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch(`/api/rooms/${room}`);
      if (!response.ok) throw new Error(String(response.status));
      const { game } = (await response.json()) as { game: unknown };
      if (isGameId(game)) return window.location.assign(gamePath(game, room));
      setProblem('unknown');
    } catch {
      setProblem('unreachable');
    }
    setBusy(false);
  };

  return (
    <form
      className="home-join"
      onSubmit={(e) => {
        e.preventDefault();
        if (code && !busy) void join(code);
      }}
    >
      <label htmlFor="home-code">Got a code from a friend?</label>
      <input
        id="home-code"
        value={text}
        onChange={(e) => {
          setText(e.target.value.toUpperCase());
          setProblem(null);
        }}
        maxLength={CODE_LENGTH}
        size={CODE_LENGTH}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
      />
      <button disabled={!code || busy}>Join</button>
      {problem && (
        <p className="problem" role="alert">
          {problem === 'unknown'
            ? 'No game has that code. It may have expired.'
            : 'The game server can’t be reached. Check your connection and try again.'}
        </p>
      )}
    </form>
  );
}
