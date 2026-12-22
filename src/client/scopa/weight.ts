import { card } from '../../game/neapolitan.ts';
import type { Order } from '../ordering.ts';

const RANKS = 100;

export function weight(id: number, order: Order): number {
  const { suit, rank } = card(id);
  return order === 'suit' ? suit * RANKS + rank : rank * RANKS + suit;
}
