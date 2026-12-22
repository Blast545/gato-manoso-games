// The parts of the UI that are plain functions: map shapes, log wording, and
// the conquest quote shown on the board.

import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions } from '../engine/actions';
import { MAPS } from '../engine/maps';
import { conquestQuote } from '../engine/queries';
import { createInitialState } from '../engine/setup';
import type { GameConfig, GameState } from '../engine/types';
import { plainLogText } from '../ui/Log';
import { mapShape } from '../ui/mapGeometry';

const points = (path: string): string[] => path.split(/[MLZ]/).filter((p) => p !== '');

describe('map shapes', () => {
  for (const map of MAPS) {
    for (const tall of [false, true]) {
      const name = `${map.id} ${tall ? 'tall' : 'wide'}`;
      const shape = mapShape(map, tall);

      it(`${name}: neighbors share a border and others do not`, () => {
        const sets = shape.regions.map((r) => new Set(points(r.path)));
        map.regions.forEach((a) => {
          map.regions.forEach((b) => {
            if (a.id >= b.id) return;
            const shared = [...(sets[a.id] ?? [])].filter((p) => sets[b.id]?.has(p)).length;
            const adjacent = map.adjacency[a.id]?.includes(b.id) ?? false;
            // Regions that only meet at a corner have a single point in common.
            if (adjacent) expect(shared, `${a.key}-${b.key}`).toBeGreaterThan(2);
            else expect(shared, `${a.key}-${b.key}`).toBeLessThanOrEqual(2);
          });
        });
      });

      it(`${name}: pieces stand clear of the border`, () => {
        for (const r of shape.regions) {
          const nearest = Math.min(
            ...points(r.path).map((p) => {
              const [x, y] = p.split(',').map(Number) as [number, number];
              return Math.hypot(x - r.anchor.x, y - r.anchor.y);
            }),
          );
          expect(nearest).toBeGreaterThan(12);
        }
      });
    }
  }
});

describe('log wording', () => {
  const map = MAPS[0] as (typeof MAPS)[number];
  const mushroom = map.regions.find((r) => r.terrain === 'mushroom')?.id ?? 0;

  it('names the region and fixes the grammar for "You"', () => {
    expect(plainLogText(`You conquers region ${mushroom} with 1 token(s).`, map)).toBe(
      `You conquer Mushroom Forest #${mushroom + 1} with 1 token.`,
    );
    expect(plainLogText(`You rolls 2 and wins the final conquest of region ${mushroom}.`, map)).toBe(
      `You roll 2 and win the final conquest of Mushroom Forest #${mushroom + 1}.`,
    );
  });

  it('leaves other players alone', () => {
    expect(plainLogText('Morwena scores 8 victory coin(s).', map)).toBe(
      'Morwena scores 8 victory coins.',
    );
  });
});

describe('conquest quote', () => {
  it('matches what the engine actually charges', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const config: GameConfig = {
        players: [
          { name: 'A', controller: 'bot' },
          { name: 'B', controller: 'bot' },
        ],
        seed,
      };
      let state: GameState = createInitialState(config, seed);
      for (let step = 0; step < 60 && !state.gameOver; step++) {
        const legal = getLegalActions(state);
        const me = state.activePlayer;
        for (const a of legal) {
          if (a.type === 'finalConquest') {
            const q = conquestQuote(state, me, a);
            expect(q.roll).toBeGreaterThanOrEqual(1);
            expect(q.roll).toBeLessThanOrEqual(3);
          }
          if (a.type !== 'conquer') continue;
          const q = conquestQuote(state, me, a);
          expect(q.roll).toBe(0);
          const line = applyAction(state, a)
            .log.slice(state.log.length)
            .find((e) => e.text.includes(' conquers region '));
          expect(line?.text).toContain(`with ${q.cost} token(s)`);
          checked++;
        }
        state = applyAction(state, legal[(seed * 7 + step * 13) % legal.length] ?? { type: 'endTurn' });
      }
    }
    expect(checked).toBeGreaterThan(200);
  });
});
