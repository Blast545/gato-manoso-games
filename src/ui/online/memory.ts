// What this device remembers about online games: the player's name, and the
// secret for each seat it holds, which is how a player gets their seat back.

import { NAME_LENGTH } from '../../online/protocol';

const KEY = 'swu-online-v1';
const KEEP = 10;

interface Memory {
  name: string;
  /** Most recent last. */
  seats: { code: string; token: string }[];
}

function load(): Memory {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Memory>;
    return {
      name: typeof data.name === 'string' ? data.name.slice(0, NAME_LENGTH) : '',
      seats: Array.isArray(data.seats) ? data.seats : [],
    };
  } catch {
    return { name: '', seats: [] };
  }
}

function save(memory: Memory): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Storage unavailable: the seat lasts until the page closes.
  }
}

export const recallName = (): string => load().name;
export const rememberName = (name: string): void => save({ ...load(), name });

export const recallToken = (code: string): string | null =>
  load().seats.find((s) => s.code === code)?.token ?? null;

/** The online game played last on this device. */
export const lastRoom = (): string | null => load().seats.at(-1)?.code ?? null;

export function rememberToken(code: string, token: string): void {
  const memory = load();
  const others = memory.seats.filter((s) => s.code !== code);
  save({ ...memory, seats: [...others, { code, token }].slice(-KEEP) });
}

export function forgetRoom(code: string): void {
  const memory = load();
  save({ ...memory, seats: memory.seats.filter((s) => s.code !== code) });
}
