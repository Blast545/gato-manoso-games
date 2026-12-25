import { useMedia } from 'gato-manoso-template/ui/useWide';

/** Phones and tablets held upright: draw the map standing up. */
export const useTall = (): boolean => useMedia('(max-width: 999px) and (max-aspect-ratio: 4/5)');
