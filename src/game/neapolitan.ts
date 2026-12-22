export type Suit = 0 | 1 | 2 | 3;

export interface Card {
  readonly id: number;
  readonly suit: Suit;
  readonly rank: number;
}

const SUITS: readonly Suit[] = [0, 1, 2, 3];
export const RANKS = 10;

export const DECK: readonly Card[] = SUITS.flatMap(suit => Array.from({ length: RANKS }, (_, index): Card => ({ id: suit * RANKS + index, suit, rank: index + 1 })));

export function card(id: number): Card {
  const found = DECK[id];
  if (found === undefined) throw new Error(`there is no card ${String(id)}`);
  return found;
}
