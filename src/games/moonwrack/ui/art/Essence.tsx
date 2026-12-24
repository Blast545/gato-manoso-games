// The five essences. Each has a shape of its own, so color is never needed to
// tell them apart.

import type { JSX } from 'react';
import type { Essence } from '../../engine/data';
import { HUES } from './palette';

const SHAPES: Record<Essence, string> = {
  ember: 'M13 1.5c1 4 6.8 7 6.8 13A7.8 7.8 0 0 1 12 22.5a7.8 7.8 0 0 1-7.8-8c0-3 1.5-5 3-6.5.3 1.8 1 2.7 2 3.2C8.8 7 10 3.5 13 1.5Z',
  brine: 'M12 1.5c3.5 5 7.3 8.8 7.3 13.3a7.3 7.3 0 0 1-14.6 0c0-4.5 3.8-8.3 7.3-13.3Z',
  moss: 'M21.5 2.5c.8 9.5-2 17.5-10 17.5-2 0-3.7-.6-5-1.7L4 21.8l-1.8-1.5 2.7-3.5C1.5 9.5 9 3 21.5 2.5Z',
  gloam: 'M15.5 1.8A10.4 10.4 0 1 0 22.3 16 8.6 8.6 0 0 1 15.5 1.8Z',
  pearl: 'M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 0 0 0-19.6Z',
};

const SHINE: Record<Essence, string> = {
  ember: 'M12.2 12.5c.5 2 3.3 3 3.3 5.5a3.4 3.4 0 0 1-6.8 0c0-2 2.5-3 3.5-5.5Z',
  brine: 'M8 13.5c-.6 3 1 5.3 3.3 5.8-3.6.4-5.3-2.9-3.3-5.8Z',
  moss: 'M18 6C12 9 8.5 12.5 6.5 16.5l1 .7C9.7 13.5 13 10 18 6Z',
  gloam: 'M8.8 6.8c-3.8 3.5-3.8 8.5-.6 11.6-1.7-4-1.5-8 .6-11.6Z',
  pearl: 'M8.5 5.8c-2.6 1-3.9 3.4-3.5 5.6 1-2.4 2.5-3.8 5-4.4.8-.8-.3-1.7-1.5-1.2Z',
};

export function EssenceIcon({ id, className }: { id: Essence; className?: string }): JSX.Element {
  const { light, mid, dark } = HUES[id];
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ? `essence ${className}` : 'essence'}
      aria-hidden="true"
      focusable="false"
    >
      <path d={SHAPES[id]} fill={mid} stroke={dark} strokeWidth="1.4" strokeLinejoin="round" />
      <path d={SHINE[id]} fill={light} />
    </svg>
  );
}
