export type Suit = 0 | 1 | 2 | 3;

export interface Card {
  readonly id: number;
  readonly suit: Suit;
  readonly rank: number;
}

const SUITS: readonly Suit[] = [0, 1, 2, 3];
const RANKS = 10;
const WORTH = new Map([[1, 11], [3, 10], [10, 4], [9, 3], [8, 2]]);

export const DECK: readonly Card[] = SUITS.flatMap(suit => Array.from({ length: RANKS }, (_, index): Card => ({ id: suit * RANKS + index, suit, rank: index + 1 })));

export function card(id: number): Card {
  const found = DECK[id];
  if (found === undefined) throw new Error(`there is no card ${String(id)}`);
  return found;
}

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
