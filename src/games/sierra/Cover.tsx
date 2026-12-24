// Sierra Mansa on the main page.

import type { JSX } from 'react';
import { Valley } from './ui/art/Valley';
import './cover.css';

export const Cover = (): JSX.Element => <Valley />;

export function CoverTitle(): JSX.Element {
  return (
    <span className="sierra-title">
      Sierra <span>Mansa</span>
    </span>
  );
}
