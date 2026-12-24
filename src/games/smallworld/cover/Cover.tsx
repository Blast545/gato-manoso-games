// Small World Underground on the main page.

import type { JSX } from 'react';
import './cover.css';

export { Cavern as Cover } from '../ui/art/Cavern';

export function CoverTitle(): JSX.Element {
  return (
    <span className="smallworld-title">
      Small World <span>Underground</span>
    </span>
  );
}
