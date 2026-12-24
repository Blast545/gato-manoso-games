import { useSyncExternalStore } from 'react';

/** Must match the desktop media query in app.css. */
const WIDE = '(min-width: 1000px) and (min-height: 560px)';

export function useWide(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(WIDE);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(WIDE).matches,
  );
}
