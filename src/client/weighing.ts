import { card, isPlain } from '../game/french.ts';
import { graded, type Order } from './ordering.ts';

const LAST = 100_000;

export function weighing(wild: (id: number) => boolean): (id: number, order: Order) => number {
  return (id, order) => {
    const held = card(id);
    return !isPlain(held) || wild(id) ? LAST + id : graded(held.suit, held.rank, order);
  };
}
