export type Suit = 0 | 1 | 2 | 3;

export interface Plain {
  readonly id: number;
  readonly kind: 'plain';
  readonly rank: number;
  readonly suit: Suit;
}

export interface Joker {
  readonly id: number;
  readonly kind: 'joker';
}

export type Card = Plain | Joker;

export const ACE = 1;
const DEUCE = 2;
export const KING = 13;
export const HIGH_ACE = 14;
export const SUITS: readonly Suit[] = [0, 1, 2, 3];
export const DECKS = 2;
const JOKERS = 4;

function plains(): Plain[] {
  const cards: Plain[] = [];
  for (let deck = 0; deck < DECKS; deck += 1)
    for (const suit of SUITS)
      for (let rank = ACE; rank <= KING; rank += 1) cards.push({ id: cards.length, kind: 'plain', rank, suit });
  return cards;
}

const PLAINS = plains();

export const DECK: readonly Card[] = [
  ...PLAINS,
  ...Array.from({ length: JOKERS }, (_, index): Joker => ({ id: PLAINS.length + index, kind: 'joker' })),
];

export function card(id: number): Card {
  const found = DECK[id];
  if (found === undefined) throw new Error(`there is no card ${String(id)}`);
  return found;
}

export function idOf({ rank, suit }: Pick<Plain, 'rank' | 'suit'>): number {
  const found = PLAINS.find(plain => plain.rank === rank && plain.suit === suit);
  if (found === undefined) throw new Error(`there is no ${String(rank)} of suit ${String(suit)}`);
  return found.id;
}

export function isPlain(candidate: Card): candidate is Plain {
  return candidate.kind === 'plain';
}

export function isJoker(id: number): boolean {
  return card(id).kind === 'joker';
}

export function isWild(id: number): boolean {
  const held = card(id);
  return held.kind === 'joker' || held.rank === DEUCE;
}

export function positions(rank: number): readonly number[] {
  return rank === ACE ? [ACE, HIGH_ACE] : [rank];
}
