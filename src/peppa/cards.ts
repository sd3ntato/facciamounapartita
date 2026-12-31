import { ACE, HIGH_ACE, idOf, plain, type Suit } from '../game/french.ts';

const SPADES: Suit = 0;
const HEARTS: Suit = 1;
export const TENCIA = idOf({ rank: 12, suit: SPADES });
const TENCIA_POINTS = 13;
const HEART_POINTS: ReadonlyMap<number, number> = new Map([[ACE, 5], [13, 4], [12, 3], [11, 2]]);

export function strength(id: number): number {
  const { rank } = plain(id);
  return rank === ACE ? HIGH_ACE : rank;
}

export function pointsOf(id: number): number {
  if (id === TENCIA) return TENCIA_POINTS;
  const { rank, suit } = plain(id);
  return suit === HEARTS ? HEART_POINTS.get(rank) ?? 1 : 0;
}

export function pointsIn(ids: readonly number[]): number {
  return ids.reduce((total, id) => total + pointsOf(id), 0);
}

export function beats(challenger: number, holder: number): boolean {
  return plain(challenger).suit === plain(holder).suit && strength(challenger) > strength(holder);
}

export function owed(hand: readonly number[], led: number | null): Suit | null {
  if (led === null) return null;
  const { suit } = plain(led);
  return hand.some(id => plain(id).suit === suit) ? suit : null;
}

export function playable(hand: readonly number[], led: number | null): number[] {
  const suit = owed(hand, led);
  return suit === null ? [...hand] : hand.filter(id => plain(id).suit === suit);
}
