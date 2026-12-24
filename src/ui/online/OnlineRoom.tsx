// An online game from the link to the final score: finding a seat, the lobby,
// and the table itself.

import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { mapForPlayerCount } from '../../engine/maps';
import { MAX_SEATS, NAME_LENGTH } from '../../online/protocol';
import type { ClientMessage, RoomView } from '../../online/protocol';
import { Game } from '../Game';
import { MapChoice, StartFrame } from '../StartFrame';
import { recallName, rememberName } from './memory';
import { roomLink, shareRoom } from './share';
import { useOnlineGame } from './useOnlineGame';

export function OnlineRoom({
  code,
  joinAs,
  onLeave,
  onShowRules,
}: {
  code: string;
  /** Take a seat under this name right away. */
  joinAs: string | null;
  onLeave: () => void;
  onShowRules: () => void;
}): JSX.Element {
  const { link, room, refusal, send, store } = useOnlineGame(code);
  const [watching, setWatching] = useState(false);
  const [copied, setCopied] = useState(false);

  const joined = useRef(false);
  useEffect(() => {
    if (!room || joined.current) return;
    joined.current = true;
    if (joinAs && room.you === null && room.status === 'lobby')
      send({ type: 'join', name: joinAs });
  }, [room, joinAs, send]);

  const yourTurn =
    store.state !== null && !store.state.gameOver && store.state.chooser === room?.you;
  useEffect(() => {
    if (!yourTurn) return;
    const title = document.title;
    document.title = 'Your turn! · Small World Underground';
    return () => {
      document.title = title;
    };
  }, [yourTurn]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2_500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const invite = (): void => void shareRoom(code).then(setCopied);

  const loading = !room || (room.status === 'playing' && !store.state);
  if (link === 'gone' || link === 'outdated' || loading) {
    return (
      <StartFrame>
        <h2>Game {code}</h2>
        <p role="status">
          {link === 'gone'
            ? 'This game can’t be opened. The code may be wrong, the game may have expired, or too many people are connected.'
            : link === 'outdated'
              ? 'A new version of the game is out.'
              : link === 'lost'
                ? 'The game server can’t be reached. Trying again…'
                : 'Connecting…'}
        </p>
        {link === 'outdated' && (
          <button className="primary" onClick={() => window.location.reload()}>
            Update now
          </button>
        )}
        <button onClick={onLeave}>Back to the start</button>
      </StartFrame>
    );
  }

  if (room.status === 'playing' && store.state && (room.you !== null || watching)) {
    return (
      <>
        <Game
          store={store}
          online={{
            seats: room.seats,
            connected: link === 'open',
            standIn: (seat) => send({ type: 'standIn', seat }),
            again: () => send({ type: 'again' }),
            invite,
            takeSeat: () => setWatching(false),
          }}
          onMenu={onLeave}
          onExit={onLeave}
          onShowRules={onShowRules}
        />
        {copied && (
          <p className="toast" role="status">
            Link copied
          </p>
        )}
      </>
    );
  }

  return (
    <StartFrame>
      {link !== 'open' && (
        <p className="connection" role="status">
          Connection lost. Reconnecting…
        </p>
      )}
      {refusal && (
        <p className="problem" role="alert">
          {refusal}
        </p>
      )}
      {room.status === 'playing' ? (
        <AwaySeats room={room} send={send} onWatch={() => setWatching(true)} />
      ) : (
        <>
          {room.you === null && <JoinForm room={room} send={send} />}
          <Lobby room={room} send={send} invite={invite} copied={copied} />
        </>
      )}
      <button className="ghost" onClick={onLeave}>
        Back to the start
      </button>
    </StartFrame>
  );
}

function JoinForm({
  room,
  send,
}: {
  room: RoomView;
  send: (m: ClientMessage) => void;
}): JSX.Element {
  const [name, setName] = useState(recallName);
  const host = room.host === null ? null : room.seats[room.host]?.name;
  if (room.seats.length >= MAX_SEATS) return <p>All five seats at this table are taken.</p>;
  return (
    <form
      className="setup-part"
      onSubmit={(e) => {
        e.preventDefault();
        rememberName(name.trim());
        send({ type: 'join', name });
      }}
    >
      <h2>{host ? `Join ${host}’s game` : 'Join this game'}</h2>
      <label className="field">
        <span>Your name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_LENGTH}
          autoComplete="given-name"
          data-testid="join-name"
        />
      </label>
      <button className="primary" disabled={name.trim() === ''} data-testid="join-room">
        Take a seat
      </button>
    </form>
  );
}

function Lobby({
  room,
  send,
  invite,
  copied,
}: {
  room: RoomView;
  send: (m: ClientMessage) => void;
  invite: () => void;
  copied: boolean;
}): JSX.Element {
  const [shuffle, setShuffle] = useState(true);
  const { seats, you, host } = room;
  const hosting = you !== null && you === host;
  const map = mapForPlayerCount(Math.max(2, seats.length));
  return (
    <>
      {you !== null && (
        <div className="invite">
          <span>Game code</span>
          <strong data-testid="lobby-code">{room.code}</strong>
          <button className={seats.length < 2 ? 'primary' : ''} onClick={invite}>
            {copied ? 'Link copied' : 'Invite friends'}
          </button>
          <span className="invite-link">{roomLink(room.code)}</span>
        </div>
      )}
      <div className="setup-part">
        <h2>At the table</h2>
        <ul className="seat-list" data-testid="seat-list">
          {seats.map((seat, i) => (
            <li key={i}>
              <span className="seat-name">
                <b>{seat.name}</b>
                <span className="muted">
                  {[
                    i === you && 'you',
                    i === host && 'host',
                    seat.kind === 'bot' && 'bot',
                    !seat.online && 'away',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              {(hosting || i === you) && (
                <button
                  className="ghost"
                  aria-label={i === you ? 'Give up your seat' : `Remove ${seat.name}`}
                  onClick={() => send({ type: 'remove', seat: i })}
                >
                  {i === you ? 'Leave' : 'Remove'}
                </button>
              )}
            </li>
          ))}
          {seats.length === 0 && <li className="muted">Nobody yet</li>}
        </ul>
        {hosting && seats.length < MAX_SEATS && (
          <button data-testid="add-bot" onClick={() => send({ type: 'addBot' })}>
            Add a bot
          </button>
        )}
      </div>
      <MapChoice map={map} />
      {hosting ? (
        <>
          <div className="field">
            <span id="order">Turn order</span>
            <div className="segmented" role="group" aria-labelledby="order">
              <button
                className={shuffle ? 'active' : ''}
                aria-pressed={shuffle}
                onClick={() => setShuffle(true)}
              >
                Random
              </button>
              <button
                className={shuffle ? '' : 'active'}
                aria-pressed={!shuffle}
                data-testid="order-listed"
                onClick={() => setShuffle(false)}
              >
                As listed
              </button>
            </div>
          </div>
          <button
            className={seats.length < 2 ? '' : 'primary'}
            disabled={seats.length < 2}
            data-testid="start-online"
            onClick={() => send({ type: 'start', shuffle })}
          >
            {seats.length < 2
              ? 'Waiting for a second player'
              : `Start with ${seats.length} players`}
          </button>
        </>
      ) : (
        you !== null && (
          <p role="status">
            {host === null ? '' : `${seats[host]?.name} starts the game when everyone is here.`}
          </p>
        )
      )}
    </>
  );
}

/** For someone who opens the link of a game that is already being played. */
function AwaySeats({
  room,
  send,
  onWatch,
}: {
  room: RoomView;
  send: (m: ClientMessage) => void;
  onWatch: () => void;
}): JSX.Element {
  const away = room.seats.flatMap((s, i) =>
    s.kind === 'human' && !s.online ? [{ name: s.name, seat: i }] : [],
  );
  return (
    <div className="setup-part">
      <h2>This game has started</h2>
      <p>
        {away.length > 0
          ? 'Were you playing on another device or browser? Pick your name to carry on here.'
          : 'Everyone is at the table. You can watch.'}
      </p>
      {away.map(({ name, seat }) => (
        <button
          key={seat}
          className="primary"
          data-testid={`claim-${seat}`}
          onClick={() => send({ type: 'claim', seat })}
        >
          Play as {name}
        </button>
      ))}
      <button data-testid="watch" onClick={onWatch}>
        Just watch
      </button>
    </div>
  );
}
