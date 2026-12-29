import { card, isJoker, isPlain, isWild, type Suit } from '../game/french.ts';
import { type SetMeld, SHORTEST_MELD } from '../game/meld.ts';

export const CANASTA = 7;
export const THREE = 3;
const MAX_WILDS = 3;
const FEWEST_NATURALS = 2;
const MOST_THREES = 4;
const RED: readonly Suit[] = [1, 2];

export function rankOf(id: number): number | null {
  const held = card(id);
  return isPlain(held) && !isWild(id) ? held.rank : null;
}

export function isRedThree(id: number): boolean {
  const held = card(id);
  return isPlain(held) && held.rank === THREE && RED.includes(held.suit);
}

export function wildsIn(ids: readonly number[]): number[] {
  return ids.filter(isWild).sort((one, other) => Number(isJoker(one)) - Number(isJoker(other)));
}

export function makeMeld(ids: readonly number[]): SetMeld | null {
  const wilds = wildsIn(ids);
  const naturals = ids.filter(id => !isWild(id));
  const [first] = naturals;
  const rank = first === undefined ? null : rankOf(first);
  if (rank === null || ids.length < SHORTEST_MELD || naturals.length < FEWEST_NATURALS || wilds.length > MAX_WILDS || naturals.some(id => rankOf(id) !== rank)) return null;
  if (rank === THREE && (wilds.length > 0 || naturals.length > MOST_THREES || naturals.some(isRedThree))) return null;
  return { kind: 'set', rank, cards: [...naturals, ...wilds] };
}

export function extendMeld(meld: Pick<SetMeld, 'cards'>, ids: readonly number[]): SetMeld | null {
  return makeMeld([...meld.cards, ...ids]);
}

export function canastaOf(meld: Pick<SetMeld, 'cards'>): 'natural' | 'mixed' | null {
  if (meld.cards.length < CANASTA) return null;
  return meld.cards.some(isWild) ? 'mixed' : 'natural';
}
