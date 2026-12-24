import { card, type Suit } from '../game/neapolitan.ts';

const WEAKEST_FIRST = [4, 5, 6, 7, 8, 9, 10, 1, 2, 3];
const ACE = 1;
const WORTHLESS = [4, 5, 6, 7];
export const WHOLE = 3;

export function strength(id: number): number {
  return WEAKEST_FIRST.indexOf(card(id).rank);
}

export function thirds(id: number): number {
  const { rank } = card(id);
  if (rank === ACE) return WHOLE;
  return WORTHLESS.includes(rank) ? 0 : 1;
}

export function thirdsIn(ids: readonly number[]): number {
  return ids.reduce((total, id) => total + thirds(id), 0);
}

export function beats(challenger: number, holder: number): boolean {
  return card(challenger).suit === card(holder).suit && strength(challenger) > strength(holder);
}

export function owed(hand: readonly number[], led: number | null): Suit | null {
  if (led === null) return null;
  const { suit } = card(led);
  return hand.some(id => card(id).suit === suit) ? suit : null;
}

export function playable(hand: readonly number[], led: number | null): number[] {
  const suit = owed(hand, led);
  return suit === null ? [...hand] : hand.filter(id => card(id).suit === suit);
}
