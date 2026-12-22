import { isWild } from '../../burraco/meld.ts';
import { card, isPlain } from '../../game/french.ts';
import { graded, type Order } from '../ordering.ts';

const WILDS_LAST = 100_000;

export function weight(id: number, order: Order): number {
  const held = card(id);
  if (!isPlain(held) || isWild(id)) return WILDS_LAST + id;
  return graded(held.suit, held.rank, order);
}
