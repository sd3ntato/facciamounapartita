import { card, isPlain } from '../game/french.ts';
import { type SetMeld, SHORTEST_MELD } from '../game/meld.ts';
import { jokerCount, MAX_JOKERS } from './meld.ts';

export const LARGEST = 4;

export function makeSet(ids: readonly number[]): SetMeld | null {
  const plains = ids.map(card).filter(isPlain);
  const [first] = plains;
  if (first === undefined || ids.length < SHORTEST_MELD || ids.length > LARGEST) return null;
  if (jokerCount(ids) > MAX_JOKERS) return null;
  if (plains.some(plain => plain.rank !== first.rank)) return null;
  if (new Set(plains.map(plain => plain.suit)).size !== plains.length) return null;
  return { kind: 'set', rank: first.rank, cards: [...ids] };
}
