// Strandline on the main page.

import type { JSX } from 'react';
import { Seascape } from './ui/art/Seascape';
import './cover.css';

export const Cover = (): JSX.Element => <Seascape />;

export const CoverTitle = (): JSX.Element => <span className="strandline-title">Strandline</span>;
