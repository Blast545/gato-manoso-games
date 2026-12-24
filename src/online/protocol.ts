// What a player's device and the game server say to each other. The server
// holds the real game; a device only ever receives what its player may see.

import type { BotSpeed } from '../bots/turn';
import type { Action, GameState, LogEntry } from '../engine/types';
import type { TrailPhases } from '../engine/undo';

/** Raise this when messages change shape, so old open pages ask to reload. */
export const PROTOCOL = 1;

export const MAX_SEATS = 5;
export const NAME_LENGTH = 12;

/** Room codes leave out letters and digits that are easily mixed up. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** A device says "ping" this often; the server treats longer silence as gone. */
export const PING_EVERY = 25_000;
export const SILENT_AFTER = 90_000;

/** The room does not exist (any more), so there is no point in reconnecting. */
export const CLOSE_NO_ROOM = 4004;
/** The page is older than the server and must be reloaded. */
export const CLOSE_OLD_PAGE = 4009;
export const CLOSE_SILENT = 4008;

export function readCode(text: string | null): string | null {
  const code = (text ?? '').trim().toUpperCase();
  const valid = code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c));
  return valid ? code : null;
}

export type ClientMessage =
  /** Always first. The token proves which seat this device already holds. */
  | { type: 'hello'; protocol: number; token: string | null }
  | { type: 'join'; name: string }
  /** Take over the seat of a player who is away, from another device. */
  | { type: 'claim'; seat: number }
  | { type: 'addBot' }
  | { type: 'remove'; seat: number }
  | { type: 'start'; shuffle: boolean }
  | { type: 'move'; action: Action }
  | { type: 'back'; index: number }
  /** Let a bot play for someone who is away, until they return. */
  | { type: 'standIn'; seat: number }
  | { type: 'speed'; speed: BotSpeed }
  /** Back to the lobby with the same players, after a finished game. */
  | { type: 'again' }
  /** Ask who is still here. */
  | { type: 'presence' };

export interface SeatView {
  name: string;
  kind: 'human' | 'bot';
  online: boolean;
  standIn: boolean;
}

export interface RoomView {
  type: 'room';
  code: string;
  status: 'lobby' | 'playing';
  seats: SeatView[];
  /** This device's seat, or null when it holds none. */
  you: number | null;
  /** Who sets up the game: the player here who sat down first. */
  host: number | null;
  speed: BotSpeed;
}

export interface GameView {
  type: 'game';
  /** Masked for the receiving player; its own `log` is always empty. */
  state: GameState;
  trail: TrailPhases;
  /** Log lines from position `from` on; the earlier ones have not changed. */
  log: { from: number; entries: LogEntry[] };
}

export type ServerMessage =
  | RoomView
  | GameView
  | { type: 'token'; token: string }
  | { type: 'refused'; reason: string };

const isIndex = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Check a message's shape. Whether it is allowed is for the room to say. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let m: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    m = parsed as Record<string, unknown>;
  } catch {
    return null;
  }
  switch (m.type) {
    case 'hello':
      return typeof m.protocol === 'number'
        ? {
            type: 'hello',
            protocol: m.protocol,
            token: typeof m.token === 'string' ? m.token : null,
          }
        : null;
    case 'join':
      return typeof m.name === 'string' ? { type: 'join', name: m.name } : null;
    case 'claim':
    case 'remove':
    case 'standIn':
      return isIndex(m.seat) ? { type: m.type, seat: m.seat } : null;
    case 'start':
      return { type: 'start', shuffle: m.shuffle === true };
    case 'move':
      // Only ever compared with the legal actions, never applied as sent.
      return typeof m.action === 'object' && m.action !== null
        ? { type: 'move', action: m.action as Action }
        : null;
    case 'back':
      return isIndex(m.index) ? { type: 'back', index: m.index } : null;
    case 'speed':
      return m.speed === 'fast' || m.speed === 'normal' ? { type: 'speed', speed: m.speed } : null;
    case 'addBot':
    case 'again':
    case 'presence':
      return { type: m.type };
    default:
      return null;
  }
}
