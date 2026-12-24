// The game server, on Cloudflare Workers. The Worker serves the built app and
// opens rooms; each room is a Durable Object that holds one game, its players'
// connections and its storage. Between messages the object sleeps while the
// connections stay open, so everything it needs is read back from storage.

import { DurableObject } from 'cloudflare:workers';
import {
  CLOSE_NO_ROOM,
  CLOSE_OLD_PAGE,
  CLOSE_SILENT,
  CODE_ALPHABET,
  CODE_LENGTH,
  PROTOCOL,
  SILENT_AFTER,
  parseClientMessage,
  readCode,
} from '../shared/online/protocol';
import type { ServerMessage } from '../shared/online/protocol';
import { gate } from '../shared/online/gate';
import type { GateSettings } from '../shared/online/gate';
import { FIRST_GAME, isGameId } from '../shared/catalog';
import type { GameId } from '../shared/catalog';
import { Refusal, Room } from '../shared/online/room';
import type { SavedRoom } from '../shared/online/room';
import { RULES } from './rules';

interface Env extends GateSettings {
  ASSETS: Fetcher;
  ROOMS: DurableObjectNamespace<GameRoom>;
}

const DAY = 24 * 60 * 60 * 1000;
/** Rooms nobody has touched for this long are deleted. */
const KEEP_ROOM = 30 * DAY;
const MAX_CONNECTIONS = 20;
const MAX_MESSAGE = 2_000;

/** What is remembered per connection while the room sleeps. */
interface Connection {
  /** The seat this device plays, if any. */
  seat: string | null;
  greeted: boolean;
  since: number;
}

function random(n: number): number {
  // Rejection sampling keeps every value equally likely.
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    const u = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    if (u < limit) return u % n;
  }
}

function newCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[random(CODE_ALPHABET.length)],
  ).join('');
}

/** Other websites must not open rooms or connections through a visitor. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return (
    origin !== null && URL.canParse(origin) && new URL(origin).host === new URL(request.url).host
  );
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const refusal = await gate(request, env);
    if (refusal) return refusal;

    if (!pathname.startsWith('/api/')) {
      const file = await env.ASSETS.fetch(request);
      // Mistyped or gone: go to the main page. Only for people: a missing
      // script must stay an error.
      const isPage = request.headers.get('Accept')?.includes('text/html');
      if (file.status !== 404 || !isPage) return file;
      return Response.redirect(new URL('/', request.url).href, 302);
    }

    const code = readCode(/^\/api\/rooms\/(\w+)$/.exec(pathname)?.[1] ?? null);
    const upgrade = request.headers.get('Upgrade') === 'websocket';

    // Which game is this the code of? Browsers name no origin when they ask,
    // and do not let other websites read the answer.
    if (code && request.method === 'GET' && !upgrade) {
      const game = await env.ROOMS.getByName(code).game();
      return Response.json({ game }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });

    if (pathname === '/api/rooms' && request.method === 'POST') {
      const wanted = new URL(request.url).searchParams.get('game') ?? FIRST_GAME;
      if (!isGameId(wanted)) return new Response('No such game', { status: 400 });
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        if (await env.ROOMS.getByName(code).open(code, wanted)) return Response.json({ code });
      }
      return new Response('No free room code', { status: 503 });
    }

    if (code && upgrade) {
      return env.ROOMS.getByName(code).fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;

export class GameRoom extends DurableObject<Env> {
  private room: Room | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    void ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<SavedRoom>('room');
      if (!saved) return;
      const game = saved.gameId ?? FIRST_GAME;
      // A room of a game that has left the site.
      if (!isGameId(game)) return ctx.storage.deleteAll();
      this.room = new Room(saved.code, game, RULES[game], saved);
    });
  }

  /** Set up a new room; false when the code is already in use. */
  async open(code: string, game: GameId): Promise<boolean> {
    if (this.room) return false;
    this.room = new Room(code, game, RULES[game]);
    await this.store();
    return true;
  }

  game(): GameId | null {
    return this.room?.gameId ?? null;
  }

  override fetch(): Response {
    const { 0: client, 1: server } = new WebSocketPair();
    if (!this.room || this.ctx.getWebSockets().length >= MAX_CONNECTIONS) {
      // Accept first: a browser cannot read why a connection was refused.
      server.accept();
      server.close(CLOSE_NO_ROOM, this.room ? 'full' : 'no such room');
    } else {
      this.ctx.acceptWebSocket(server);
      remember(server, { seat: null, greeted: false, since: Date.now() });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const room = this.room;
    if (!room) return socket.close(CLOSE_NO_ROOM, 'no such room');
    const message =
      typeof raw === 'string' && raw.length <= MAX_MESSAGE ? parseClientMessage(raw) : null;
    if (!message) return;
    if (message.type === 'hello' && message.protocol !== PROTOCOL) {
      return socket.close(CLOSE_OLD_PAGE, 'reload the page');
    }

    const connection = recall(socket);
    if (!connection.greeted && message.type !== 'hello') return;
    this.dropSilent();
    const before = room.log;
    let result;
    try {
      result = room.handle(connection.seat, message, { online: this.online(), random, secret });
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      // A move is refused when the device was a step behind, for instance after
      // a double tap: showing where things stand says enough.
      if (message.type === 'move' || message.type === 'back') this.sendGame(socket, 0);
      else send(socket, { type: 'refused', reason: error.message });
      return;
    }
    remember(socket, { ...connection, seat: result.id, greeted: true });
    if (result.token !== undefined) send(socket, { type: 'token', token: result.token });
    if (message.type !== 'presence') await this.store();
    if (message.type !== 'move' && message.type !== 'back') this.broadcastRoom();
    if (room.log !== before) this.broadcastGame(before);
    else if (['hello', 'join', 'claim'].includes(message.type)) this.sendGame(socket, 0);
  }

  override webSocketClose(socket: WebSocket): void {
    this.left(socket);
  }

  override webSocketError(socket: WebSocket): void {
    this.left(socket);
  }

  /** Either a bot's turn to move has come, or the room has been idle for long. */
  override async alarm(): Promise<void> {
    if (!this.room) return;
    if (this.room.botDue() === null) {
      const idle = Date.now() - ((await this.ctx.storage.get<number>('touched')) ?? 0);
      if (idle < KEEP_ROOM) return this.ctx.storage.setAlarm(Date.now() + KEEP_ROOM - idle);
      for (const socket of this.ctx.getWebSockets()) socket.close(CLOSE_NO_ROOM, 'room expired');
      this.room = null;
      return this.ctx.storage.deleteAll();
    }
    const before = this.room.log;
    this.room.playBot();
    await this.store();
    this.broadcastGame(before);
  }

  private async store(): Promise<void> {
    if (!this.room) return;
    const now = Date.now();
    await Promise.all([
      this.ctx.storage.put({ room: this.room.save(), touched: now }),
      this.ctx.storage.setAlarm(now + (this.room.botDue() ?? KEEP_ROOM)),
    ]);
  }

  // ------------------------------------------------------------ connections

  private online(): Set<string> {
    const seats = this.ctx.getWebSockets().map((s) => recall(s).seat);
    return new Set(seats.filter((seat) => seat !== null));
  }

  /** A phone that loses its signal never says goodbye; it only stops pinging. */
  private dropSilent(): void {
    for (const socket of this.ctx.getWebSockets()) {
      const connection = recall(socket);
      const pinged = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0;
      if (Date.now() - Math.max(pinged, connection.since) < SILENT_AFTER) continue;
      remember(socket, { ...connection, seat: null });
      socket.close(CLOSE_SILENT, 'silent');
    }
  }

  private left(socket: WebSocket): void {
    remember(socket, { ...recall(socket), seat: null });
    this.broadcastRoom();
  }

  private broadcastRoom(): void {
    const online = this.online();
    for (const socket of this.ctx.getWebSockets()) {
      const { seat, greeted } = recall(socket);
      if (this.room && greeted) send(socket, this.room.roomView(seat, online));
    }
  }

  private sendGame(socket: WebSocket, logFrom: number): void {
    const { seat, greeted } = recall(socket);
    const view = greeted ? this.room?.gameView(seat, logFrom) : null;
    if (view) send(socket, view);
  }

  /** Everyone has the log as it was `before`, so only what follows is sent. */
  private broadcastGame(before: Room['log']): void {
    const now = this.room?.log ?? [];
    let shared = 0;
    while (before && shared < now.length && now[shared] === before[shared]) shared++;
    for (const socket of this.ctx.getWebSockets()) this.sendGame(socket, shared);
  }
}

function secret(): string {
  return crypto.randomUUID();
}

function remember(socket: WebSocket, connection: Connection): void {
  socket.serializeAttachment(connection);
}

function recall(socket: WebSocket): Connection {
  return socket.deserializeAttachment() as Connection;
}

function send(socket: WebSocket, message: ServerMessage): void {
  // A connection that is just closing cannot be written to, and need not be.
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}
