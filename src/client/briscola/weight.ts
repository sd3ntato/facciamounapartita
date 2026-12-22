import { strength } from '../../briscola/cards.ts';
import { card } from '../../game/neapolitan.ts';
import { graded, type Order } from '../ordering.ts';

export function weight(id: number, order: Order): number {
  return graded(card(id).suit, strength(id), order);
}
