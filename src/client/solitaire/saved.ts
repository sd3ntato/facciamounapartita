import { count } from '../shapes.ts';

export interface Match<Move> {
  readonly deck: readonly number[];
  readonly moves: readonly Move[];
  readonly begun: boolean;
  readonly spent: number | null;
}

export function savedMatch<Move>(key: string, cards: readonly number[], moveOf: (value: unknown) => Move): Match<Move> | null {
  const text = localStorage.getItem(key);
  if (text === null) return null;
  const value: unknown = JSON.parse(text);
  if (typeof value !== 'object' || value === null || !('deck' in value) || !('moves' in value) || !('begun' in value) || typeof value.begun !== 'boolean' || !Array.isArray(value.deck) || !Array.isArray(value.moves)) throw new Error(`the saved ${key} is malformed`);
  const match = { deck: value.deck.map(count), moves: value.moves.map(moveOf), begun: value.begun, spent: 'spent' in value && value.spent !== null ? count(value.spent) : null };
  if (match.deck.length !== cards.length || cards.some(id => !match.deck.includes(id))) throw new Error('the saved deck is malformed');
  return match;
}

export function saveMatch(key: string, match: Match<unknown>): void {
  localStorage.setItem(key, JSON.stringify(match));
}
