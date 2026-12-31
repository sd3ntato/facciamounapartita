export const PILES = ['stock', 'pile', 'pots'] as const;

export type Zone = 'table' | 'hand' | (typeof PILES)[number];

export interface Pointer {
  readonly zone: Zone;
  readonly x: number;
  readonly y: number;
  readonly carrying: boolean;
}

export const POINTER_COLORS = ['#c8643c', '#3f7fbf', '#4f9a5a', '#9a5fb0', '#b8912f'] as const;

export const HOTSPOT = '4 3';

export function pointerFile(seat: number): string {
  return `/pointers/${String(seat)}.svg`;
}

export function pointerSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-opacity=".35"/></filter><path d="M4 3 20 10.5 12.5 12.5 9.5 20Z" fill="${color}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" filter="url(#s)"/></svg>`;
}
