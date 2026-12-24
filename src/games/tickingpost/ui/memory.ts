// What this device remembers between games: the stamps won, and whether to
// show pencil marks.

const ALBUM = 'tickingpost-album';
const PENCIL = 'tickingpost-pencil';

export function album(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(ALBUM) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function addToAlbum(parcel: string): void {
  try {
    localStorage.setItem(ALBUM, JSON.stringify([...new Set([...album(), parcel])]));
  } catch {
    // Storage unavailable: the stamp is only shown this once.
  }
}

export function pencilOn(): boolean {
  try {
    return localStorage.getItem(PENCIL) !== 'off';
  } catch {
    return true;
  }
}

export function setPencil(on: boolean): void {
  try {
    localStorage.setItem(PENCIL, on ? 'on' : 'off');
  } catch {
    // Storage unavailable: the choice lasts until the page closes.
  }
}
