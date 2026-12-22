import { isJoker } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { rankPoints, runPoints } from './points.ts';

export const MAX_JOKERS = 1;

export function jokerCount(ids: readonly number[]): number {
  return ids.filter(isJoker).length;
}

export function meldPoints(meld: Meld): number {
  if (meld.kind === 'set') return meld.cards.length * rankPoints(meld.rank);
  return meld.cards.reduce((total, _, index) => total + runPoints(meld.start + index), 0);
}
