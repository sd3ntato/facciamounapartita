import { card, RANKS, type Suit } from '../game/neapolitan.ts';

const WORTH = new Map([[1, 11], [3, 10], [10, 4], [9, 3], [8, 2]]);

export function worth(id: number): number {
  return WORTH.get(card(id).rank) ?? 0;
}

export function strength(id: number): number {
  return worth(id) * RANKS + card(id).rank;
}

export function beats(challenger: number, holder: number, trump: Suit): boolean {
  const played = card(challenger).suit;
  const held = card(holder).suit;
  return played === held ? strength(challenger) > strength(holder) : played === trump;
}

export function pointsIn(cards: readonly number[]): number {
  return cards.reduce((total, id) => total + worth(id), 0);
}
