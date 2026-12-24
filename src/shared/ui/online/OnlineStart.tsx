// Start screen, "With friends": open a new online game or go to one by code.

import { useState } from 'react';
import type { JSX } from 'react';
import type { GameId } from '../../catalog';
import { CODE_LENGTH, NAME_LENGTH, readCode } from '../../online/protocol';
import { signInIfAsked } from '../signIn';
import { lastRoom, recallName, rememberName } from './memory';

async function openRoom(game: GameId): Promise<string | null> {
  try {
    const response = await fetch(`/api/rooms?game=${game}`, { method: 'POST' });
    signInIfAsked(response);
    const body = response.ok ? ((await response.json()) as { code?: string }) : {};
    return readCode(body.code ?? null);
  } catch {
    return null;
  }
}

export function OnlineStart({
  game,
  onOpenRoom,
}: {
  game: GameId;
  onOpenRoom: (code: string, joinAs: string | null) => void;
}): JSX.Element {
  const [name, setName] = useState(recallName);
  const [codeText, setCodeText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const last = lastRoom(game);
  const code = readCode(codeText);
  const named = name.trim() !== '';

  const enter = (room: string): void => {
    rememberName(name.trim());
    onOpenRoom(room, name.trim());
  };

  const create = async (): Promise<void> => {
    setBusy(true);
    setFailed(false);
    const room = await openRoom(game);
    setBusy(false);
    if (room) enter(room);
    else setFailed(true);
  };

  return (
    <>
      <p>Everyone plays on their own device. You open a game and send your friends the link.</p>
      {last && (
        <button data-testid="rejoin" onClick={() => onOpenRoom(last, null)}>
          Return to game {last}
        </button>
      )}
      <label className="field">
        <span>Your name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_LENGTH}
          autoComplete="given-name"
          data-testid="online-name"
        />
      </label>
      <button
        className="primary"
        disabled={busy || !named}
        onClick={() => void create()}
        data-testid="create-room"
      >
        {busy ? 'Opening…' : 'Open a new game'}
      </button>
      {failed && (
        <p className="problem" role="alert">
          The game server can’t be reached. Check your connection and try again.
        </p>
      )}
      <form
        className="join-code"
        onSubmit={(e) => {
          e.preventDefault();
          if (code && named) enter(code);
        }}
      >
        <label className="field">
          <span>Or join with a code</span>
          <input
            value={codeText}
            onChange={(e) => setCodeText(e.target.value.toUpperCase())}
            maxLength={CODE_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            data-testid="room-code"
          />
        </label>
        <button disabled={!code || !named}>Join</button>
      </form>
    </>
  );
}
