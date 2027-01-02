import type { Bond } from './pairing.ts';
import { rivalsAfter, type Thrown } from './trick.ts';

interface Lying {
  readonly trick: readonly Thrown[];
  readonly gone: readonly number[];
  readonly turn: number;
  readonly players: readonly { readonly cards: number }[];
}

interface Suits {
  readonly bond: Bond;
  readonly deck: readonly number[];
  readonly trump: number;
  readonly suitOf: (id: number) => number;
  readonly tops: (challenger: number, held: number) => boolean;
}

export function surety({ trick, gone, turn, players }: Lying, hand: readonly number[], seat: number, { bond, deck, trump, suitOf, tops }: Suits): (winning: number, led: number) => number {
  const seen = new Set([...hand, ...gone, ...trick.map(({ card }) => card)]);
  const hidden = deck.filter(id => !seen.has(id));
  const rivals = rivalsAfter(trick, seat, players.length, bond);
  const cards = players[(turn + 1) % players.length]?.cards ?? 0;
  const missing = hidden.length === 0 ? 0 : 1 - Math.min(1, cards / hidden.length);
  const none = (ids: readonly number[]): number => (ids.length === 0 ? 1 : missing ** ids.length);
  return (winning, led) => {
    const following = hidden.filter(id => suitOf(id) === led);
    const higher = suitOf(winning) === led ? none(following.filter(id => tops(id, winning))) : 1;
    const cut = led === trump ? 0 : none(following) * (1 - none(hidden.filter(id => suitOf(id) === trump && tops(id, winning))));
    return (higher * (1 - cut)) ** rivals;
  };
}
