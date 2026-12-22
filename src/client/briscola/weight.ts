import { strength } from '../../briscola/cards.ts';
import { card } from '../../game/neapolitan.ts';
import type { Order } from '../ordering.ts';

const RANKS = 1000;

export function weight(id: number, order: Order): number {
  const { suit } = card(id);
  return order === 'suit' ? suit * RANKS + strength(id) : strength(id) * RANKS + suit;
}
