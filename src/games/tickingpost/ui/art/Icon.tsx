import type { JSX } from 'react';
import { ICON_PATHS } from './iconPaths';

// The set has no tuning fork, so this one is our own.
const FORK =
  'M148 32h48v196c0 44 24 68 60 68s60-24 60-68V32h48v200c0 58-34 98-84 108v140h-48V340c-50-10-84-50-84-108ZM60 120h32v112H60ZM420 120h32v112h-32Z';

export type IconId = keyof typeof ICON_PATHS | 'fork';

export const iconPath = (id: IconId): string => (id === 'fork' ? FORK : ICON_PATHS[id]);

/** A one-colour icon that takes the surrounding text colour. Decorative by default. */
export function Icon({ id, className }: { id: IconId; className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 512 512" className={className ? `icon ${className}` : 'icon'} aria-hidden="true" focusable="false">
      <path d={iconPath(id)} fill="currentColor" />
    </svg>
  );
}
