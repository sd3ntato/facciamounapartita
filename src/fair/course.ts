import { FIGURES } from './figures.ts';

export const CHIPS = 100;
export const ENTRY = 10;
export const HAND = 3;
export const LOT = 5;
export const SHARES = [10, 20, 30, 40] as const;
export const LOSERS = FIGURES.length - SHARES.length;

const HIDDEN: readonly number[] = [2, 4];
const MARKETS: readonly number[] = [24, 32];
const GROUPS = [{ until: 24, cards: 6 }, { until: 32, cards: 4 }, { until: FIGURES.length, cards: 1 }] as const;

export function lotsFor(seats: number): number {
  return (FIGURES.length - HAND * seats) / LOT;
}

export function isHidden(lot: number): boolean {
  return HIDDEN.includes(lot);
}

export function isMarket(drawn: number): boolean {
  return MARKETS.includes(drawn);
}

export function groupAt(drawn: number): number {
  const group = GROUPS.find(({ until }) => drawn < until);
  if (group === undefined) throw new Error('every figure has been drawn');
  return group.cards;
}

export function prizesOf(pot: number): number[] {
  const smaller = SHARES.slice(0, -1).map(share => Math.floor(pot * share / 100));
  return [...smaller, pot - smaller.reduce((sum, chips) => sum + chips, 0)];
}
