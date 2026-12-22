import { isWild } from '../../burraco/meld.ts';
import { card, isPlain } from '../../game/french.ts';
import type { Order } from '../ordering.ts';

const WILDS_LAST = 1000;

export function weight(id: number, order: Order): number {
  const held = card(id);
  if (!isPlain(held) || isWild(id)) return WILDS_LAST + id;
  return order === 'suit' ? held.suit * 100 + held.rank : held.rank * 10 + held.suit;
}
