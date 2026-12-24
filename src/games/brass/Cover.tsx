// Brass: Birmingham on the main page: the same scene as its start screen.

import type { JSX } from 'react';
import dusk from './art/view-start.webp';
import './cover.css';

export function Cover(): JSX.Element {
  return <img src={dusk} alt="" className="brass-cover" />;
}

export function CoverTitle(): JSX.Element {
  return (
    <span className="brass-title">
      Brass <span>Birmingham</span>
    </span>
  );
}
