import { DEALT, laidOut, type Move, moved, type Table } from '../../solitaire/table.ts';
import { count } from '../shapes.ts';

const KEY = 'solitaire';

export interface Match {
  readonly deck: readonly number[];
  readonly moves: Move[];
  readonly begun: boolean;
}

export function tableOf({ deck, moves }: Pick<Match, 'deck' | 'moves'>): Table {
  return moves.reduce(moved, laidOut(deck));
}

function moveOf(value: unknown): Move {
  if (typeof value !== 'object' || value === null || !('from' in value) || !('to' in value)) throw new Error('a saved move is malformed');
  return { from: count(value.from), to: count(value.to) };
}

export function savedMatch(): Match | null {
  const text = localStorage.getItem(KEY);
  if (text === null) return null;
  const value: unknown = JSON.parse(text);
  if (typeof value !== 'object' || value === null || !('deck' in value) || !('moves' in value) || !('begun' in value) || typeof value.begun !== 'boolean' || !Array.isArray(value.deck) || !Array.isArray(value.moves)) throw new Error('the saved solitaire is malformed');
  const match = { deck: value.deck.map(count), moves: value.moves.map(moveOf), begun: value.begun };
  if (match.deck.length !== DEALT.length || DEALT.some(id => !match.deck.includes(id))) throw new Error('the saved deck is malformed');
  tableOf(match);
  return match;
}

export function saveMatch(match: Match): void {
  localStorage.setItem(KEY, JSON.stringify(match));
}
