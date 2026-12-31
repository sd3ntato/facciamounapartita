import { ACE, KING, PLAIN_DECK, plain, type Suit, suitName } from '../game/french.ts';
import { allied } from '../game/pairing.ts';
import { takerOf, type Thrown } from '../game/trick.ts';

const LOWEST = 7;
export const JACK = 11;
export const QUEEN = 12;
export const LAST = 10;

export const PACK = PLAIN_DECK.flatMap(({ id, rank }) => (rank === ACE || rank >= LOWEST ? [id] : []));

const PLAIN_ORDER: readonly number[] = [7, 8, 9, JACK, QUEEN, KING, 10, ACE];
const TRUMP_ORDER: readonly number[] = [7, 8, QUEEN, KING, 10, ACE, 9, JACK];
const PLAIN_POINTS: ReadonlyMap<number, number> = new Map([[ACE, 11], [10, 10], [KING, 4], [QUEEN, 3], [JACK, 2]]);
const TRUMP_POINTS: ReadonlyMap<number, number> = new Map([...PLAIN_POINTS, [JACK, 20], [9, 14]]);

export function suitOf(id: number): Suit {
  return plain(id).suit;
}

export function strength(id: number, trump: Suit): number {
  const { rank, suit } = plain(id);
  return (suit === trump ? TRUMP_ORDER : PLAIN_ORDER).indexOf(rank);
}

export function pointsOf(id: number, trump: Suit): number {
  const { rank, suit } = plain(id);
  return (suit === trump ? TRUMP_POINTS : PLAIN_POINTS).get(rank) ?? 0;
}

export function pointsIn(ids: readonly number[], trump: Suit): number {
  return ids.reduce((total, id) => total + pointsOf(id, trump), 0);
}

export function tops(challenger: number, held: number, trump: Suit): boolean {
  return suitOf(challenger) === suitOf(held) ? strength(challenger, trump) > strength(held, trump) : suitOf(challenger) === trump;
}

export function holderIn(trick: readonly Thrown[], trump: Suit | null): Thrown | null {
  return trump === null ? null : takerOf(trick, (challenger, held) => tops(challenger, held, trump));
}

export interface Owing {
  readonly hand: readonly number[];
  readonly trick: readonly Thrown[];
  readonly trump: Suit;
  readonly seat: number;
  readonly seats: number;
}

export interface Bound {
  readonly cards: readonly number[];
  readonly duty: string | null;
}

export function bound({ hand, trick, trump, seat, seats }: Owing): Bound {
  const held = holderIn(trick, trump);
  const [first] = trick;
  if (held === null || first === undefined) return { cards: hand, duty: null };
  const led = suitOf(first.card);
  const following = hand.filter(id => suitOf(id) === led);
  if (led !== trump && following.length > 0) return { cards: following, duty: `rispondere a ${suitName(led)}` };
  const trumps = hand.filter(id => suitOf(id) === trump);
  if (trumps.length === 0 || (led !== trump && allied(seat, held.seat, seats))) return { cards: hand, duty: null };
  const higher = trumps.filter(id => tops(id, held.card, trump));
  if (higher.length > 0 && suitOf(held.card) === trump) return { cards: higher, duty: 'salire di briscola' };
  return { cards: trumps, duty: led === trump ? `rispondere a ${suitName(trump)}` : 'giocare briscola' };
}
