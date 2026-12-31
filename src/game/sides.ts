import type { Meld } from './meld.ts';

interface Spread<M extends Meld> {
  readonly melds: readonly M[];
  readonly owners: readonly number[];
}

export const SIDES = 2;

export function sideOf(seat: number): number {
  return seat % SIDES;
}

export function homeOf(seat: number, sides: readonly unknown[]): number {
  return seat % sides.length;
}

export function meldsOf<M extends Meld>({ melds, owners }: Spread<M>, side: number): M[] {
  return melds.filter((_, index) => owners[index] === side);
}

export function placeAmong(owners: readonly number[], side: number, own: number): number {
  const index = owners.flatMap((owner, at) => (owner === side ? [at] : []))[own];
  if (index === undefined) throw new Error(`side ${String(side)} has no meld ${String(own)}`);
  return index;
}
