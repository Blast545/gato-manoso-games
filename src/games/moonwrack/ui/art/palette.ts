import type { Essence } from '../../engine/data';

/** Light, middle and dark of each essence. */
export const HUES: Record<Essence, { light: string; mid: string; dark: string; night: string }> = {
  ember: { light: '#ffd9a0', mid: '#ff8b3d', dark: '#a5391c', night: '#3a1a1e' },
  brine: { light: '#c9f4fa', mid: '#43c1dd', dark: '#176a8c', night: '#0c2c43' },
  moss: { light: '#e6f7b4', mid: '#8fcb52', dark: '#3f7a35', night: '#14322c' },
  gloam: { light: '#e6dbff', mid: '#ad90f5', dark: '#5a3fa3', night: '#231a45' },
  pearl: { light: '#ffffff', mid: '#f7e6c4', dark: '#b18f66', night: '#2e2b38' },
};

/** One color per seat: sail cloths that stay apart for color-blind players. */
export const SEATS = ['#ffb648', '#5fd0e6', '#f18db0', '#b5dc6c'] as const;

export const colorOf = (seat: number): string => SEATS[seat % SEATS.length] ?? SEATS[0];
