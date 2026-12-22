import { isJoker, type Suit } from '../game/french.ts';
import { rankPoints, runPoints } from './points.ts';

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

export const MAX_JOKERS = 1;
export const SHORTEST_MELD = 3;

export function jokerCount(ids: readonly number[]): number {
  return ids.filter(isJoker).length;
}

export function meldPoints(meld: Meld): number {
  if (meld.kind === 'set') return meld.cards.length * rankPoints(meld.rank);
  return meld.cards.reduce((total, _, index) => total + runPoints(meld.start + index), 0);
}

export function represented(meld: Meld, index: number): number {
  return meld.kind === 'set' ? meld.rank : meld.start + index;
}
