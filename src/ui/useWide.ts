import { useSyncExternalStore } from 'react';

/** Must match the desktop media query in app.css. */
const WIDE = '(min-width: 1000px) and (min-height: 560px)';
/** Phones and tablets held upright: draw the map standing up. */
const TALL = '(max-width: 999px) and (max-aspect-ratio: 4/5)';

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
  );
}

export const useWide = (): boolean => useMedia(WIDE);
export const useTall = (): boolean => useMedia(TALL);
