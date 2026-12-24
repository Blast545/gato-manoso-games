// Bundles of essences in words, for the log and for screen readers.

import { ESSENCES } from './data';
import type { Bundle } from './data';
import { amount } from './queries';

export function inWords(bundle: Bundle): string {
  const parts = ESSENCES.flatMap((e) => {
    const n = amount(bundle, e);
    return n === 0 ? [] : [`${n} ${e === 'pearl' && n > 1 ? 'pearls' : e}`];
  });
  const last = parts.pop();
  if (last === undefined) return 'nothing';
  return parts.length > 0 ? `${parts.join(', ')} and ${last}` : last;
}
