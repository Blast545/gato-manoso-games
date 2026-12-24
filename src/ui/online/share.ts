export const roomLink = (code: string): string => `${window.location.origin}/?room=${code}`;

/** Hand the link to the phone's share menu, or copy it. True when copied. */
export async function shareRoom(code: string): Promise<boolean> {
  const url = roomLink(code);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && 'share' in navigator) {
    try {
      await navigator.share({ title: 'Small World Underground', text: 'Join my game', url });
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
