import type { Bond } from './pairing.ts';

export interface Thrown {
  readonly seat: number;
  readonly card: number;
}

export interface Throw {
  readonly type: 'throw';
  readonly card: number;
}

export function takerOf(trick: readonly Thrown[], beats: (challenger: number, holder: number) => boolean): Thrown | null {
  const [first, ...others] = trick;
  if (first === undefined) return null;
  return others.reduce((best, thrown) => (beats(thrown.card, best.card) ? thrown : best), first);
}

export function rivalsAfter(trick: readonly Thrown[], seat: number, seats: number, bond: Bond): number {
  const left = seats - trick.length - 1;
  return Array.from({ length: left }, (_, step) => (seat + step + 1) % seats).filter(other => !bond(seat, other, seats)).length;
}
