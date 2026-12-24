import type { JSX } from 'react';
import { ICON_PATHS } from './iconPaths';

export type IconId = keyof typeof ICON_PATHS;

/** A one-colour icon that takes the surrounding text colour. Decorative by default. */
export function Icon({ id, className }: { id: IconId; className?: string }): JSX.Element {
  return (
    <svg
      viewBox="0 0 512 512"
      className={className ? `icon ${className}` : 'icon'}
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[id]} fill="currentColor" />
    </svg>
  );
}
