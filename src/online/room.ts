// One online game: who sits where, what they may do, and what each of them may
// see. Knows nothing about sockets or storage, so it runs in the tests as is;
// src/server/worker.ts connects it to the network.

import { BOT_NAMES } from '../bots/names';
import { botDecision, botDelay } from '../bots/turn';
import type { BotSpeed } from '../bots/turn';
import { getLegalActions } from '../engine/actions';
import { newTable, play, rewind } from '../engine/table';
import type { Table } from '../engine/table';
import type { Action, GameState, LogEntry } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import { MAX_SEATS, NAME_LENGTH } from './protocol';
import type { ClientMessage, GameView, RoomView } from './protocol';

interface Seat {
  id: string;
  name: string;
  kind: 'human' | 'bot';
  /** The secret held by the device that plays this seat; null for bots. */
  token: string | null;
  /** Counts up as people sit down; the longest at the table hosts. */
  arrival: number;
  /** A bot plays for this person until they return. */
  standIn: boolean;
}

interface Move {
  action: Action;
  /** Why, when a bot made it. */
  reason: string | null;
}

/**
 * The game as stored: the last position nobody can go back past, plus the moves
 * since. Keeping a position instead of the whole action log means that a new
 * version of the rules does not break the games in progress.
 */
interface SavedTable {
  state: GameState;
  log: LogEntry[];
  sealed: boolean;
  moves: Move[];
}

export interface SavedRoom {
  code: string;
  seats: Seat[];
  speed: BotSpeed;
  game: SavedTable | null;
}

/** What the room needs from outside to stay testable. */
export interface RoomContext {
  /** Ids of the seats whose device is connected. */
  online: ReadonlySet<string>;
  /** Uniform integer in [0, n). */
  random: (n: number) => number;
  secret: () => string;
}

/** Said to the player who asked for something the room cannot do. */
export class Refusal extends Error {}

/** Same action, whatever the order of its fields. */
function actionKey(action: Action): string {
  return JSON.stringify(Object.entries(action).sort(([a], [b]) => (a < b ? -1 : 1)));
}

function cleanName(raw: string, taken: string[]): string {
  // The log gives "You" the solo game's second-person grammar.
  let name = raw.replace(/[\p{C}\s]+/gu, ' ').trim();
  name = [...name].slice(0, NAME_LENGTH).join('').trim();
  if (name === '' || /^you$/i.test(name)) name = 'Player';
  let unique = name;
  for (let n = 2; taken.includes(unique); n++) {
    unique = `${[...name]
      .slice(0, NAME_LENGTH - 2)
      .join('')
      .trim()} ${n}`;
  }
  return unique;
}

export class Room {
  private seats: Seat[];
  private speed: BotSpeed;
  private table: Table | null = null;
  private moves: Move[] = [];
  private base: Omit<SavedTable, 'moves'> | null = null;

  constructor(
    readonly code: string,
    saved?: SavedRoom,
  ) {
    this.seats = saved?.seats ?? [];
    this.speed = saved?.speed ?? 'normal';
    if (saved?.game) {
      const { state, log, sealed, moves } = saved.game;
      this.setBase({ state, log, trail: { states: [], sealed } });
      try {
        for (const move of moves) this.advance(move.action, move.reason);
      } catch {
        // The rules changed under this turn: it resumes from the last good move.
      }
    }
  }

  save(): SavedRoom {
    return {
      code: this.code,
      seats: this.seats,
      speed: this.speed,
      game: this.base && { ...this.base, moves: this.moves },
    };
  }

  /** Changes identity whenever there is a new position to show. */
  get log(): readonly LogEntry[] | null {
    return this.table?.log ?? null;
  }

  get position(): GameState | null {
    return this.table?.state ?? null;
  }

  // ---------------------------------------------------------------- views

  seatIndex(id: string | null): number | null {
    const index = this.seats.findIndex((s) => s.id === id);
    return index < 0 ? null : index;
  }

  roomView(id: string | null, online: ReadonlySet<string>): RoomView {
    return {
      type: 'room',
      code: this.code,
      status: this.table ? 'playing' : 'lobby',
      seats: this.seats.map((s) => ({
        name: s.name,
        kind: s.kind,
        online: s.kind === 'bot' || online.has(s.id),
        standIn: s.standIn,
      })),
      you: this.seatIndex(id),
      host: this.host(online),
      speed: this.speed,
    };
  }

  /** The game as the holder of this seat may see it, or as a spectator. */
  gameView(id: string | null, logFrom: number): GameView | null {
    if (!this.table) return null;
    const { state, log, trail } = this.table;
    const seat = this.seatIndex(id) ?? -1;
    // The seed would give away every card and die roll.
    const seedless = { ...state, config: { ...state.config, seed: 0 }, log: [] };
    return {
      type: 'game',
      state: state.gameOver ? { ...seedless, rng: 0 } : getVisibleState(seedless, seat),
      trail:
        seat === state.chooser
          ? { states: trail.states.map(({ phase }) => ({ phase })), sealed: trail.sealed }
          : { states: [], sealed: false },
      log: { from: logFrom, entries: log.slice(logFrom) },
    };
  }

  // ------------------------------------------------------------- requests

  /**
   * Carry out a request from the holder of seat `id` (null: a visitor).
   * Returns the seat this device holds from now on, with its token if new.
   * Throws a Refusal when the request is not possible.
   */
  handle(
    id: string | null,
    message: ClientMessage,
    context: RoomContext,
  ): { id: string | null; token?: string } {
    if (message.type === 'hello') return { id: this.welcomeBack(message.token) };
    if (message.type === 'presence') return { id };

    const me = this.seatIndex(id);
    if (message.type === 'join' || message.type === 'claim') {
      // A second tap on Join must not take a second seat.
      if (me !== null) return { id };
      return message.type === 'join'
        ? this.join(message.name, context)
        : this.claim(message.seat, context);
    }
    if (me === null) throw new Refusal('Take a seat first.');
    switch (message.type) {
      case 'addBot':
        this.mustSetUp(me, context);
        if (this.seats.length >= MAX_SEATS) throw new Refusal('The table is full.');
        this.seats.push({
          id: context.secret(),
          name: BOT_NAMES.find((n) => !this.names().includes(n)) ?? 'Bot',
          kind: 'bot',
          token: null,
          arrival: this.nextArrival(),
          standIn: false,
        });
        break;
      case 'remove':
        // Anyone may give up their own seat; only the host removes others.
        if (message.seat !== me) this.mustSetUp(me, context);
        if (this.table) throw new Refusal('The game has already started.');
        this.seats.splice(message.seat, 1);
        break;
      case 'start':
        this.mustSetUp(me, context);
        this.start(message.shuffle, context);
        break;
      case 'move':
        this.move(me, message.action);
        break;
      case 'back': {
        if (this.table?.state.chooser !== me) throw new Refusal('It is not your turn.');
        const target = rewind(this.table, message.index);
        // A second tap on Undo may arrive when there is nothing left to undo.
        if (!target) break;
        this.table = target;
        this.moves = this.moves.slice(0, message.index);
        break;
      }
      case 'standIn': {
        const seat = this.seats[message.seat];
        if (!this.table || seat?.kind !== 'human') throw new Refusal('There is nobody to replace.');
        if (context.online.has(seat.id)) throw new Refusal(`${seat.name} is back.`);
        seat.standIn = true;
        break;
      }
      case 'speed':
        this.speed = message.speed;
        break;
      case 'again':
        // Two players may both ask; the second finds the lobby already open.
        if (this.table && !this.table.state.gameOver) {
          throw new Refusal('This game is not over yet.');
        }
        this.table = null;
        this.base = null;
        this.moves = [];
        for (const seat of this.seats) seat.standIn = false;
        break;
    }
    return { id };
  }

  /** Milliseconds until the next bot move, or null when a person has the move. */
  botDue(): number | null {
    const state = this.table?.state;
    if (!state || state.gameOver) return null;
    const seat = this.seats[state.chooser];
    if (seat?.kind !== 'bot' && !seat?.standIn) return null;
    return botDelay(this.speed, state.phase);
  }

  playBot(): void {
    if (!this.table || this.botDue() === null) return;
    const decision = botDecision(this.table.state);
    if (decision) this.advance(decision.action, decision.reason);
  }

  // ------------------------------------------------------------- internals

  private nextArrival(): number {
    return Math.max(0, ...this.seats.map((s) => s.arrival)) + 1;
  }

  private names(): string[] {
    return this.seats.map((s) => s.name);
  }

  private host(online: ReadonlySet<string>): number | null {
    const people = this.seats
      .filter((s) => s.kind === 'human')
      .sort((a, b) => a.arrival - b.arrival);
    const host = people.find((s) => online.has(s.id)) ?? people[0];
    return host ? this.seats.indexOf(host) : null;
  }

  private mustSetUp(me: number, context: RoomContext): void {
    if (this.table) throw new Refusal('The game has already started.');
    if (this.host(context.online) !== me) throw new Refusal('Only the host can do that.');
  }

  private welcomeBack(token: string | null): string | null {
    const seat = token === null ? undefined : this.seats.find((s) => s.token === token);
    if (!seat) return null;
    seat.standIn = false;
    return seat.id;
  }

  private join(name: string, context: RoomContext): { id: string; token: string } {
    if (this.table) throw new Refusal('The game has already started.');
    if (this.seats.length >= MAX_SEATS) throw new Refusal('The table is full.');
    const seat = {
      id: context.secret(),
      name: cleanName(name, this.names()),
      kind: 'human' as const,
      token: context.secret(),
      arrival: this.nextArrival(),
      standIn: false,
    };
    this.seats.push(seat);
    return { id: seat.id, token: seat.token };
  }

  private claim(index: number, context: RoomContext): { id: string; token: string } {
    const seat = this.seats[index];
    if (seat?.kind !== 'human') throw new Refusal('That seat is not free.');
    if (context.online.has(seat.id)) throw new Refusal(`${seat.name} is at the table.`);
    // A new secret, so the device that held the seat before cannot return to it.
    seat.token = context.secret();
    seat.standIn = false;
    return { id: seat.id, token: seat.token };
  }

  private start(shuffle: boolean, context: RoomContext): void {
    if (this.seats.length < 2) throw new Refusal('You need at least two players.');
    if (shuffle) {
      for (let i = this.seats.length - 1; i > 0; i--) {
        const j = context.random(i + 1);
        [this.seats[i], this.seats[j]] = [this.seats[j] as Seat, this.seats[i] as Seat];
      }
    }
    const players = this.seats.map((s) => ({ name: s.name, controller: s.kind }));
    this.setBase(newTable({ players, seed: context.random(0x100000000) }));
  }

  private move(me: number, wanted: Action): void {
    const state = this.table?.state;
    if (!state || state.gameOver || state.chooser !== me) throw new Refusal('It is not your turn.');
    const key = actionKey(wanted);
    const action = getLegalActions(state).find((a) => actionKey(a) === key);
    if (!action) throw new Refusal('That move is no longer possible.');
    this.advance(action, null);
  }

  private advance(action: Action, reason: string | null): void {
    if (!this.table) return;
    const next = play(this.table, action, reason);
    if (next.trail.states.length === 0) {
      this.setBase(next);
    } else {
      this.table = next;
      this.moves = [...this.moves, { action, reason }];
    }
  }

  private setBase(table: Table): void {
    this.table = table;
    this.base = { state: table.state, log: table.log, sealed: table.trail.sealed };
    this.moves = [];
  }
}
