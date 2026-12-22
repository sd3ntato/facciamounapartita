import type { Suit } from './french.ts';

export interface RunMeld {
  readonly kind: 'run';
  readonly suit: Suit;
  readonly start: number;
  readonly cards: readonly number[];
}

export interface SetMeld {
  readonly kind: 'set';
  readonly rank: number;
  readonly cards: readonly number[];
}

export type Meld = RunMeld | SetMeld;

export const SHORTEST_MELD = 3;

export function represented(meld: Meld, index: number): number {
  return meld.kind === 'set' ? meld.rank : meld.start + index;
}
