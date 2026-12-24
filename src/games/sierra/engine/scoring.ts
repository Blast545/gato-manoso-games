// What a land is worth. Fifteen goals, three per animal; a game uses one of
// each. The text of a goal is what players read, so it must say exactly what
// `points` does. The example of each goal is drawn in the game and tested.

import { ANIMALS, HABITATS } from './data';
import type { Animal, Habitat } from './data';
import { distance, neighbors } from './hex';
import type { GameState, Land } from './types';

export interface Goal {
  name: string;
  text: string;
  points: (land: Land, homes: string[]) => number;
  /** "habitat" or "habitat animal" by cell, and what it scores. */
  example: { cells: Record<string, string>; points: number };
}

export type Goals = Record<Animal, number>;

/** Groups of touching cells among these. */
export function groups(cells: readonly string[], near = neighbors): string[][] {
  const open = new Set(cells);
  const found: string[][] = [];
  for (const start of cells) {
    if (!open.delete(start)) continue;
    const group = [start];
    for (const cell of group) {
      for (const next of near(cell)) if (open.delete(next)) group.push(next);
    }
    found.push(group);
  }
  return found;
}

const cellsOf = (land: Land, habitat: Habitat): string[] =>
  Object.keys(land).filter((k) => land[k]?.habitat === habitat);

const count = (cells: readonly string[], test: (key: string) => boolean): number =>
  cells.reduce((n, k) => n + (test(k) ? 1 : 0), 0);

const sum = <T>(items: readonly T[], value: (item: T) => number): number =>
  items.reduce((n, item) => n + value(item), 0);

/** The value at this index, or the last one beyond the end. */
const upTo = (values: readonly number[], index: number): number =>
  values[Math.min(index, values.length - 1)] ?? 0;

export const GOALS: Record<Animal, readonly [Goal, Goal, Goal]> = {
  condor: [
    {
      name: 'Open sky',
      text: 'Each condor scores 1 point for every land hex touching it that has no animal, up to 4.',
      points: (land, homes) =>
        sum(homes, (k) =>
          Math.min(4, count(neighbors(k), (n) => land[n] !== undefined && land[n].animal === null)),
        ),
      example: {
        cells: { '0,0': 'peaks condor', '1,0': 'forest', '0,1': 'canyon', '-1,1': 'lagoon capybara', '0,-1': 'peaks' },
        points: 3,
      },
    },
    {
      name: 'Edge of the world',
      text: 'Each condor scores 1 point for every side of its hex where your land ends, up to 3.',
      points: (land, homes) => sum(homes, (k) => Math.min(3, count(neighbors(k), (n) => !land[n]))),
      example: {
        cells: { '0,0': 'canyon condor', '-1,0': 'canyon', '-1,1': 'lagoon', '0,1': 'forest', '1,0': 'peaks' },
        points: 2,
      },
    },
    {
      name: 'Wide wings',
      text: 'Count the steps between your two condors farthest apart, up to 10. Add 1 point per condor.',
      points: (_, homes) =>
        homes.length +
        Math.min(10, Math.max(0, ...homes.flatMap((a, i) => homes.slice(i + 1).map((b) => distance(a, b))))),
      example: {
        cells: { '-1,0': 'peaks condor', '0,0': 'forest', '1,0': 'forest', '2,0': 'canyon condor', '0,1': 'peaks condor' },
        points: 6,
      },
    },
  ],
  puma: [
    {
      name: 'Keep your distance',
      text: 'Each puma scores 1 point per step to the nearest other puma, up to 4. A puma with no other scores 4.',
      points: (_, homes) =>
        sum(homes, (a) => Math.min(4, ...homes.filter((b) => b !== a).map((b) => distance(a, b)))),
      example: {
        cells: { '-1,0': 'forest puma', '0,0': 'grassland', '1,0': 'lagoon', '2,0': 'peaks puma', '0,1': 'peaks', '1,-1': 'forest' },
        points: 6,
      },
    },
    {
      name: 'On the prowl',
      text: 'Each puma scores 1 point for every kind of animal, other than pumas, found exactly two steps away.',
      points: (land, homes) => {
        const settled = Object.keys(land).filter((k) => land[k]?.animal);
        return sum(homes, (k) => {
          const kinds = new Set(settled.filter((o) => distance(k, o) === 2).map((o) => land[o]?.animal));
          kinds.delete('puma');
          return kinds.size;
        });
      },
      example: {
        cells: { '0,0': 'forest puma', '1,0': 'grassland', '2,0': 'grassland capybara', '-1,0': 'canyon', '-1,-1': 'canyon condor', '-1,1': 'lagoon', '-2,2': 'lagoon flamingo', '0,-1': 'forest toucan' },
        points: 3,
      },
    },
    {
      name: 'Own domain',
      text: 'A puma with a habitat area to itself scores 1 point per hex of that area, up to 6. Areas with two or more pumas score nothing.',
      points: (land) =>
        sum([...groups(cellsOf(land, 'peaks')), ...groups(cellsOf(land, 'forest'))], (area) =>
          count(area, (k) => land[k]?.animal === 'puma') === 1 ? Math.min(6, area.length) : 0,
        ),
      example: {
        cells: { '0,0': 'forest puma', '1,0': 'forest', '0,1': 'forest', '-1,1': 'forest', '-1,0': 'lagoon', '1,-1': 'peaks puma', '0,-1': 'peaks puma' },
        points: 4,
      },
    },
  ],
  toucan: [
    {
      name: 'Seed carriers',
      text: 'Each toucan scores 1 point for every different habitat touching its hex, up to 4.',
      points: (land, homes) =>
        sum(homes, (k) => {
          const kinds = new Set(neighbors(k).flatMap((n) => land[n]?.habitat ?? []));
          return Math.min(4, kinds.size);
        }),
      example: {
        cells: { '0,0': 'grassland toucan', '1,0': 'forest', '0,1': 'forest', '-1,1': 'lagoon', '0,-1': 'peaks' },
        points: 3,
      },
    },
    {
      name: 'Deep woods',
      text: 'Each toucan scores 1 point for every forest hex touching it.',
      points: (land, homes) => sum(homes, (k) => count(neighbors(k), (n) => land[n]?.habitat === 'forest')),
      example: {
        cells: { '0,0': 'forest toucan', '1,0': 'forest', '0,1': 'forest', '-1,1': 'grassland', '-1,0': 'forest', '0,-1': 'peaks' },
        points: 3,
      },
    },
    {
      name: 'Calling across',
      text: 'Toucans exactly two steps apart hear each other. Your longest chain of calls scores 1, 4, 7, 11, 15 or 20 points for 1, 2, 3, 4, 5 or 6 toucans.',
      points: (_, homes) => {
        const heard = (k: string): string[] => homes.filter((o) => distance(k, o) === 2);
        const longest = Math.max(0, ...groups(homes, heard).map((g) => g.length));
        return upTo([0, 1, 4, 7, 11, 15, 20], longest);
      },
      example: {
        cells: { '-1,0': 'forest toucan', '0,0': 'grassland', '1,0': 'grassland toucan', '0,1': 'forest', '0,2': 'forest toucan', '1,1': 'lagoon' },
        points: 7,
      },
    },
  ],
  capybara: [
    {
      name: 'Shared bath',
      text: 'Each lagoon scores 2, 5, 9 or 14 points for 1, 2, 3 or 4 capybaras bathing in it.',
      points: (land) =>
        sum(groups(cellsOf(land, 'lagoon')), (lagoon) =>
          upTo([0, 2, 5, 9, 14], count(lagoon, (k) => land[k]?.animal === 'capybara')),
        ),
      example: {
        cells: { '0,0': 'lagoon capybara', '1,0': 'lagoon capybara', '0,1': 'lagoon', '-1,1': 'lagoon capybara', '-1,0': 'grassland capybara', '0,-1': 'forest' },
        points: 9,
      },
    },
    {
      name: 'Pool party',
      text: 'Each lagoon with a capybara in it scores 1 point for every kind of animal living in it or right beside it, capybaras included.',
      points: (land) =>
        sum(groups(cellsOf(land, 'lagoon')), (lagoon) => {
          if (!lagoon.some((k) => land[k]?.animal === 'capybara')) return 0;
          const guests = [...lagoon, ...lagoon.flatMap((k) => neighbors(k))];
          return new Set(guests.flatMap((k) => land[k]?.animal ?? [])).size;
        }),
      example: {
        cells: { '0,0': 'lagoon capybara', '1,0': 'lagoon', '0,1': 'grassland toucan', '2,-1': 'canyon flamingo', '-1,0': 'grassland', '1,-1': 'peaks' },
        points: 3,
      },
    },
    {
      name: 'Dry feet',
      text: 'Each capybara on grassland scores 2 points for every lagoon hex touching it, up to 6.',
      points: (land, homes) =>
        sum(homes, (k) =>
          land[k]?.habitat === 'grassland'
            ? Math.min(6, 2 * count(neighbors(k), (n) => land[n]?.habitat === 'lagoon'))
            : 0,
        ),
      example: {
        cells: { '0,0': 'grassland capybara', '1,0': 'lagoon', '0,1': 'lagoon', '-1,1': 'forest', '-1,0': 'grassland', '0,-1': 'canyon' },
        points: 4,
      },
    },
  ],
  flamingo: [
    {
      name: 'Round dance',
      text: 'Every land hex without a flamingo scores 2 points if two flamingos touch it, or 5 points if three or more do.',
      points: (land) =>
        sum(Object.keys(land), (k) =>
          land[k]?.animal === 'flamingo'
            ? 0
            : upTo([0, 0, 2, 5], count(neighbors(k), (n) => land[n]?.animal === 'flamingo')),
        ),
      example: {
        cells: { '0,0': 'forest', '1,0': 'canyon flamingo', '-1,1': 'lagoon flamingo', '0,-1': 'canyon flamingo', '0,1': 'grassland', '1,-1': 'canyon' },
        points: 9,
      },
    },
    {
      name: 'Reflections',
      text: 'Two flamingos on opposite sides of a lagoon hex score 6 points.',
      points: (land) =>
        sum(cellsOf(land, 'lagoon'), (k) => {
          const near = neighbors(k);
          const pairs = [0, 1, 2].filter(
            (i) =>
              land[near[i] ?? '']?.animal === 'flamingo' && land[near[i + 3] ?? '']?.animal === 'flamingo',
          );
          return pairs.length * 6;
        }),
      example: {
        cells: { '0,0': 'lagoon', '1,0': 'lagoon flamingo', '-1,0': 'canyon flamingo', '0,1': 'lagoon', '-1,1': 'grassland', '0,-1': 'forest' },
        points: 6,
      },
    },
    {
      name: 'Salt and water',
      text: 'Each flamingo touching both a lagoon hex and a canyon hex scores 3 points.',
      points: (land, homes) =>
        3 *
        count(homes, (k) => {
          const near = neighbors(k).map((n) => land[n]?.habitat);
          return near.includes('lagoon') && near.includes('canyon');
        }),
      example: {
        cells: { '0,0': 'lagoon flamingo', '1,0': 'canyon', '0,1': 'lagoon', '-1,1': 'lagoon flamingo', '-1,0': 'forest', '0,-1': 'grassland' },
        points: 3,
      },
    },
  ],
};

export interface Score {
  /** The size of the largest area of each habitat. */
  habitats: Record<Habitat, number>;
  /** For having the largest of all players: LEAD, or 1 for each who shares it. */
  leads?: Record<Habitat, number>;
  /** Only in edition 1: the smallest area, which counts twice. */
  balance?: number;
  animals: Record<Animal, number>;
  /** One point for each left over, in edition 1 for every two. */
  fireflies: number;
  total: number;
}

const goalPoints = (land: Land, animal: Animal, homes: string[], goals: Goals): number =>
  homes.length === 0 ? 0 : (GOALS[animal][goals[animal]]?.points(land, homes) ?? 0);

export const animalPoints = (land: Land, animal: Animal, goals: Goals): number =>
  goalPoints(
    land,
    animal,
    Object.keys(land).filter((k) => land[k]?.animal === animal),
    goals,
  );

const perKey = <K extends string>(keys: readonly K[], value: (key: K) => number): Record<K, number> =>
  Object.fromEntries(keys.map((k) => [k, value(k)])) as Record<K, number>;

/** Points for the largest area of a habitat among all players. */
export const LEAD = 3;
/** Playing alone, the areas to beat. */
export const LONE_RIVAL = 7;

/** The largest area of each habitat that any other player has; null in edition 1, where it does not matter. */
export type Rivals = Record<Habitat, number> | null;

/** `left`: the fireflies not spent. */
export function scoreLand(land: Land, goals: Goals, left: number, rivals: Rivals): Score {
  // One pass over the land, because bots score thousands of lands per move.
  const cells = Object.fromEntries(HABITATS.map((h) => [h, [] as string[]])) as Record<Habitat, string[]>;
  const homes = Object.fromEntries(ANIMALS.map((a) => [a, [] as string[]])) as Record<Animal, string[]>;
  for (const key of Object.keys(land)) {
    const cell = land[key];
    if (cell?.habitat) cells[cell.habitat].push(key);
    if (cell?.animal) homes[cell.animal].push(key);
  }
  const habitats = perKey(HABITATS, (h) => largest(cells[h]));
  const animals = perKey(ANIMALS, (a) => goalPoints(land, a, homes[a], goals));
  const base = sum(Object.values(habitats), (n) => n) + sum(Object.values(animals), (n) => n);
  if (!rivals) {
    const balance = Math.min(...Object.values(habitats));
    const fireflies = Math.floor(left / 2);
    return { habitats, balance, animals, fireflies, total: base + balance + fireflies };
  }
  const leads = perKey(HABITATS, (h) => (habitats[h] > rivals[h] ? LEAD : habitats[h] === rivals[h] ? 1 : 0));
  const total = base + sum(Object.values(leads), (n) => n) + left;
  return { habitats, leads, animals, fireflies: left, total };
}

const largest = (cells: readonly string[]): number => Math.max(0, ...groups(cells).map((g) => g.length));

/** What this player's areas are compared with. */
export function rivalsOf(s: Pick<GameState, 'edition' | 'players'>, player: number): Rivals {
  if (s.edition === 1) return null;
  const others = s.players.filter((_, i) => i !== player);
  return perKey(HABITATS, (h) =>
    others.length === 0 ? LONE_RIVAL : Math.max(...others.map((p) => largest(cellsOf(p.land, h)))),
  );
}

/** Everybody's score as things stand. */
export const standings = (s: GameState): Score[] =>
  s.players.map((p, i) => scoreLand(p.land, s.goals, p.fireflies, rivalsOf(s, i)));

/** The players with the best score. More fireflies break a tie, in edition 1 the larger smallest area. */
export function winners(scores: readonly Score[]): number[] {
  const rank = (s: Score): number => s.total * 100 + (s.balance ?? s.fireflies);
  const best = Math.max(...scores.map(rank));
  return scores.flatMap((s, i) => (rank(s) === best ? [i] : []));
}
