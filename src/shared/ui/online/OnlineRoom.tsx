// An online game from the link to the final score: finding a seat, the lobby,
// and the table itself.

import { useEffect, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { GAMES, gamePath, isGameId } from '../../catalog';
import { NAME_LENGTH } from '../../online/protocol';
import type { ClientMessage, RoomView } from '../../online/protocol';
import type { GameRules, GameTypes } from '../../rules';
import type { GameUi } from '../gameUi';
import { recallName, rememberName } from './memory';
import { roomLink, shareRoom } from './share';
import { useOnlineGame } from './useOnlineGame';

export function OnlineRoom<G extends GameTypes>({
  game,
  code,
  joinAs,
  onLeave,
  onShowRules,
}: {
  game: GameUi<G>;
  code: string;
  /** Take a seat under this name right away. */
  joinAs: string | null;
  onLeave: () => void;
  onShowRules: () => void;
}): JSX.Element {
  const { link, room, refusal, send, store } = useOnlineGame(code, game.id, game.rules);
  const { Frame, Table, SeatsPreview } = game;
  const { title } = GAMES[game.id];
  const [watching, setWatching] = useState(false);
  const [copied, setCopied] = useState(false);

  const elsewhere =
    room && isGameId(room.game) && room.game !== game.id ? gamePath(room.game, code) : null;
  const joined = useRef(false);
  useEffect(() => {
    if (!room || joined.current) return;
    joined.current = true;
    // The code of another game was opened here: go to that game.
    if (elsewhere) return window.location.replace(elsewhere);
    if (joinAs && room.you === null && room.status === 'lobby')
      send({ type: 'join', name: joinAs });
  }, [room, joinAs, send, elsewhere]);

  const yourTurn =
    store.state !== null && room !== null && game.rules.toMove(store.state) === room.you;
  useEffect(() => {
    if (!yourTurn) return;
    document.title = `Your turn! · ${title}`;
    return () => {
      document.title = title;
    };
  }, [yourTurn, title]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2_500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const invite = (): void => void shareRoom(game.id, code).then(setCopied);

  const loading = !room || elsewhere !== null || (room.status === 'playing' && !store.state);
  if (link === 'gone' || link === 'outdated' || loading) {
    return (
      <Frame>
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
      </Frame>
    );
  }

  if (room.status === 'playing' && store.state && (room.you !== null || watching)) {
    return (
      <>
        <Table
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
    <Frame>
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
          {room.you === null && <JoinForm room={room} maxSeats={game.rules.maxSeats} send={send} />}
          <Lobby
            rules={game.rules}
            link={roomLink(game.id, code)}
            room={room}
            send={send}
            invite={invite}
            copied={copied}
          >
            <SeatsPreview seats={Math.max(game.rules.minSeats, room.seats.length)} />
          </Lobby>
        </>
      )}
      <button className="ghost" onClick={onLeave}>
        Back to the start
      </button>
    </Frame>
  );
}

function JoinForm({
  room,
  maxSeats,
  send,
}: {
  room: RoomView;
  maxSeats: number;
  send: (m: ClientMessage) => void;
}): JSX.Element {
  const [name, setName] = useState(recallName);
  const host = room.host === null ? null : room.seats[room.host]?.name;
  if (room.seats.length >= maxSeats) return <p>All seats at this table are taken.</p>;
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
  rules,
  link,
  room,
  send,
  invite,
  copied,
  children,
}: {
  rules: Pick<GameRules<GameTypes>, 'minSeats' | 'maxSeats'>;
  link: string;
  room: RoomView;
  send: (m: ClientMessage) => void;
  invite: () => void;
  copied: boolean;
  /** What the table will look like. */
  children: ReactNode;
}): JSX.Element {
  const [shuffle, setShuffle] = useState(true);
  const { seats, you, host } = room;
  const hosting = you !== null && you === host;
  const missing = rules.minSeats - seats.length;
  return (
    <>
      {you !== null && (
        <div className="invite">
          <span>Game code</span>
          <strong data-testid="lobby-code">{room.code}</strong>
          <button className={seats.length < 2 ? 'primary' : ''} onClick={invite}>
            {copied ? 'Link copied' : 'Invite friends'}
          </button>
          <span className="invite-link">{link}</span>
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
        {hosting && seats.length < rules.maxSeats && (
          <button data-testid="add-bot" onClick={() => send({ type: 'addBot' })}>
            Add a bot
          </button>
        )}
      </div>
      {children}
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
            className={missing > 0 ? '' : 'primary'}
            disabled={missing > 0}
            data-testid="start-online"
            onClick={() => send({ type: 'start', shuffle })}
          >
            {missing > 0
              ? `Waiting for ${missing === 1 ? 'one more player' : `${missing} more players`}`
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
