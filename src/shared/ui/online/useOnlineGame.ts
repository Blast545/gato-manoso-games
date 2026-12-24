// The device's side of an online game: keeps a connection to the room open,
// reopens it when it drops, and offers the game to the screen in the same form
// as a solo game. The server decides everything; nothing is worked out here.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameId } from '../../catalog';
import { CLOSE_NO_ROOM, CLOSE_OLD_PAGE, PING_EVERY, PROTOCOL } from '../../online/protocol';
import type { ClientMessage, RoomView, ServerMessage } from '../../online/protocol';
import type { GameRules, GameTypes, Trail } from '../../rules';
import type { TableStore } from '../../store';
import { signInIfAsked } from '../signIn';
import { forgetRoom, recallToken, rememberToken } from './memory';

/** How long a connection may stay silent after being asked for a sign of life. */
const PATIENCE = 5_000;
const SLOWEST_RETRY = 10_000;
/** While waiting for someone, check this often that they are still there. */
const CHECK_PRESENCE = 45_000;

export type Link = 'connecting' | 'open' | 'lost' | 'gone' | 'outdated';

export interface OnlineGame<G extends GameTypes> {
  link: Link;
  room: RoomView | null;
  /** Why the last request was turned down. */
  refusal: string | null;
  send: (message: ClientMessage<G['Action']>) => void;
  store: TableStore<G>;
}

interface Position<G extends GameTypes> {
  state: G['State'];
  trail: Trail<G['Step']>;
  log: G['Entry'][];
}

export function useOnlineGame<G extends GameTypes>(
  code: string,
  game: GameId,
  rules: GameRules<G>,
): OnlineGame<G> {
  const [link, setLink] = useState<Link>('connecting');
  const [room, setRoom] = useState<RoomView | null>(null);
  const [position, setPosition] = useState<Position<G> | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const send = useCallback((message: ClientMessage<G['Action']>) => {
    setRefusal(null);
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }, []);

  useEffect(() => {
    let retry: number | undefined;
    let verdict: number | undefined;
    let failures = 0;
    let finished = false;

    const drop = (): void => {
      window.clearTimeout(retry);
      window.clearTimeout(verdict);
      verdict = undefined;
      const socket = socketRef.current;
      socketRef.current = null;
      if (!socket) return;
      socket.onopen = socket.onmessage = socket.onclose = null;
      socket.close();
    };

    const retryLater = (): void => {
      drop();
      setLink('lost');
      retry = window.setTimeout(connect, Math.min(500 * 2 ** failures++, SLOWEST_RETRY));
    };

    const connect = (): void => {
      drop();
      const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const socket = new WebSocket(`${scheme}://${window.location.host}/api/rooms/${code}`);
      socketRef.current = socket;
      let opened = false;
      socket.onopen = () => {
        opened = true;
        const hello: ClientMessage = {
          type: 'hello',
          protocol: PROTOCOL,
          token: recallToken(code),
        };
        socket.send(JSON.stringify(hello));
      };
      socket.onmessage = (event: MessageEvent<string>) => {
        window.clearTimeout(verdict);
        verdict = undefined;
        if (event.data === 'pong') return;
        failures = 0;
        receive(JSON.parse(event.data) as ServerMessage<G>);
      };
      socket.onclose = (event) => {
        if (event.code !== CLOSE_NO_ROOM && event.code !== CLOSE_OLD_PAGE) {
          // A socket cannot say why it was refused; a plain request can.
          if (!opened) fetch(`/api/rooms/${code}`).then(signInIfAsked, () => undefined);
          return retryLater();
        }
        finished = true;
        drop();
        setLink(event.code === CLOSE_OLD_PAGE ? 'outdated' : 'gone');
        if (event.code === CLOSE_NO_ROOM && event.reason !== 'full') forgetRoom(code);
      };
    };

    const receive = (message: ServerMessage<G>): void => {
      switch (message.type) {
        case 'room':
          setLink('open');
          setRoom(message);
          if (message.status === 'lobby') setPosition(null);
          break;
        case 'game': {
          const { from, entries } = message.log;
          setPosition((old) => ({
            state: message.state,
            trail: message.trail,
            log: [...(old?.log.slice(0, from) ?? []), ...entries],
          }));
          break;
        }
        case 'token':
          rememberToken(game, code, message.token);
          break;
        case 'refused':
          setRefusal(message.reason);
          break;
      }
    };

    /** Phones cut connections without telling the page, so ask and see. */
    const check = (): void => {
      if (finished) return;
      const socket = socketRef.current;
      if (socket?.readyState === WebSocket.CONNECTING) return;
      if (socket?.readyState !== WebSocket.OPEN) return connect();
      socket.send('ping');
      verdict ??= window.setTimeout(retryLater, PATIENCE);
    };
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') check();
    };

    connect();
    const pinging = window.setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) check();
    }, PING_EVERY);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', check);
    return () => {
      finished = true;
      drop();
      window.clearInterval(pinging);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', check);
    };
  }, [code, game]);

  // Someone who loses their signal looks present until the server is asked.
  const toMove = position ? rules.toMove(position.state) : null;
  const waiting =
    toMove !== null && toMove !== room?.you && room?.seats[toMove]?.kind === 'human';
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') send({ type: 'presence' });
    }, CHECK_PRESENCE);
    return () => window.clearInterval(timer);
  }, [waiting, send]);

  return {
    link,
    room,
    refusal,
    send,
    store: {
      state: position?.state ?? null,
      uiLog: position?.log ?? [],
      humanSeat: room?.you ?? -1,
      dispatch: (action) => send({ type: 'move', action }),
      trail: position?.trail ?? { states: [], sealed: false },
      goBack: (index) => send({ type: 'back', index }),
      speed: room?.speed ?? 'normal',
      setSpeed: (speed) => send({ type: 'speed', speed }),
    },
  };
}
