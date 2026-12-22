import { card } from '../../game/neapolitan.ts';
import { graded, type Order } from '../ordering.ts';

export function weight(id: number, order: Order): number {
  const { suit, rank } = card(id);
  return graded(suit, rank, order);
}
