// Every game in the catalog has all of its parts, and no two share storage.

import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameInfo } from 'gato-manoso-template/catalog';
import { GAMES } from '../../catalog';

const games: [string, GameInfo][] = Object.entries(GAMES);

describe('the catalog', () => {
  it.each(games)('%s has its page, icons, manifest and rules', (id, info) => {
    expect(info.id).toBe(id);
    expect(id).toMatch(/^[a-z][a-z0-9]*$/);
    const files = [
      `${id}/index.html`,
      `public/${id}/manifest.webmanifest`,
      ...[180, 192, 512].map((size) => `public/${id}/icon-${size}.png`),
      `docs/${id}`,
    ];
    expect(files.filter((file) => !existsSync(file))).toEqual([]);
  });

  it('gives every game storage of its own', () => {
    const keys = games.flatMap(([, info]) => [info.saveKey, info.speedKey]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
