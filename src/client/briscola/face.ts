import { card, strength } from '../../briscola/cards.ts';
import type { Order } from '../ordering.ts';
import type { Picture } from '../page.ts';

const SUIT_NAMES = ['denari', 'coppe', 'spade', 'bastoni'] as const;
const SUIT_FILES = ['D', 'C', 'S', 'B'] as const;
const RANK_NAMES = new Map([[1, 'asso'], [8, 'fante'], [9, 'cavallo'], [10, 're']]);
const RANKS = 1000;

export function suitName(id: number): string {
  return SUIT_NAMES[card(id).suit];
}

export function picture(id: number): Picture {
  const { suit, rank } = card(id);
  return { src: `napoletane/${SUIT_FILES[suit]}${String(rank)}.webp`, alt: `${RANK_NAMES.get(rank) ?? String(rank)} di ${suitName(id)}` };
}

export function weight(id: number, order: Order): number {
  const { suit } = card(id);
  return order === 'suit' ? suit * RANKS + strength(id) : strength(id) * RANKS + suit;
}
