import { card } from '../../game/french.ts';
import { graded, type Order } from '../ordering.ts';

const JOKERS_LAST = 100_000;

export function weight(id: number, order: Order): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKERS_LAST + id;
  return graded(held.suit, held.rank, order);
}
