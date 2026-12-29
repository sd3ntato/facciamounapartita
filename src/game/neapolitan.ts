export type Suit = 0 | 1 | 2 | 3;

export interface Card {
  readonly id: number;
  readonly suit: Suit;
  readonly rank: number;
}

export const SUITS = [0, 1, 2, 3] as const satisfies readonly Suit[];
export const RANKS = 10;
const FACES = 3;
const SUIT_NAMES = ['denari', 'coppe', 'spade', 'bastoni'] as const;
const RANK_NAMES = new Map([[1, 'asso'], [8, 'fante'], [9, 'cavallo'], [10, 're']]);

export const DECK: readonly Card[] = SUITS.flatMap(suit => Array.from({ length: RANKS }, (_, index): Card => ({ id: suit * RANKS + index, suit, rank: index + 1 })));

export function cardAt(rank: number, suit: Suit): number {
  return suit * RANKS + rank - 1;
}

export function card(id: number): Card {
  const found = DECK[id];
  if (found === undefined) throw new Error(`there is no card ${String(id)}`);
  return found;
}

export function suitName(suit: Suit): string {
  return SUIT_NAMES[suit];
}

export function isFace(rank: number): boolean {
  return rank > RANKS - FACES;
}

export function rankName(rank: number): string {
  return RANK_NAMES.get(rank) ?? String(rank);
}

export function cardName(id: number): string {
  const { suit, rank } = card(id);
  return `${rankName(rank)} di ${suitName(suit)}`;
}
