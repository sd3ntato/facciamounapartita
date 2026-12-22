import { card } from '../../scala40/cards.ts';
import type { Order } from '../ordering.ts';

const JOKERS_LAST = 1000;

export function weight(id: number, order: Order): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKERS_LAST + id;
  return order === 'suit' ? held.suit * 100 + held.rank : held.rank * 10 + held.suit;
}
