import { card, DECK as FRENCH, KING, type Plain, SUITS } from '../game/french.ts';

const SIZE = SUITS.length * KING;

export const DECK = FRENCH.slice(0, SIZE);

function plain(id: number): Plain {
  const found = card(id);
  if (found.kind === 'joker' || id >= SIZE) throw new Error(`card ${String(id)} is not in this deck`);
  return found;
}

export function rankOf(id: number): number {
  return plain(id).rank;
}

export function rankAfter(rank: number): number {
  return rank % KING + 1;
}
