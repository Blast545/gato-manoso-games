import { GAMES, gamePath } from '../../catalog';
import type { GameId } from '../../catalog';

export const roomLink = (game: GameId, code: string): string =>
  window.location.origin + gamePath(game, code);

/** Hand the link to the phone's share menu, or copy it. True when copied. */
export async function shareRoom(game: GameId, code: string): Promise<boolean> {
  const url = roomLink(game, code);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && 'share' in navigator) {
    try {
      await navigator.share({ title: GAMES[game].title, text: 'Join my game', url });
      return false;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // Sharing is not possible here: copy instead.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    window.prompt('Copy this link', url);
    return false;
  }
}
