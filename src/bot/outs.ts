import { ACE, card, HIGH_ACE, isPlain, KING, type Plain, type Suit } from '../game/cards.ts';
import { positions } from '../game/runs.ts';

const COPIES = 2;
const SUITS: readonly Suit[] = [0, 1, 2, 3];

export type Unseen = (rank: number, suit: Suit) => number;

export function unseen(seen: readonly number[]): Unseen {
  const plains = seen.map(card).filter(isPlain);
  return (rank, suit) => COPIES - plains.filter(held => held.rank === rank && held.suit === suit).length;
}

function between(low: number, high: number): number[] {
  if (high - low === 1) return [low - 1, high + 1].filter(at => at >= ACE && at <= HIGH_ACE);
  return high - low === 2 ? [low + 1] : [];
}

function completing(a: Plain, b: Plain, left: Unseen): number {
  if (a.rank === b.rank) return a.suit === b.suit ? 0 : SUITS.filter(suit => suit !== a.suit && suit !== b.suit).reduce<number>((total, suit) => total + left(a.rank, suit), 0);
  if (a.suit !== b.suit) return 0;
  const slots = positions(a.rank).flatMap(one => positions(b.rank).flatMap(two => between(Math.min(one, two), Math.max(one, two))));
  return slots.reduce((total, at) => total + left(at > KING ? ACE : at, a.suit), 0);
}

export function outs(hand: readonly number[], left: Unseen): number {
  const plains = hand.map(card).filter(isPlain);
  return plains.reduce((total, one, index) => total + plains.slice(index + 1).reduce((sum, two) => sum + completing(one, two, left), 0), 0);
}
