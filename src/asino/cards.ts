import { card as french, DECK as FRENCH, KING, SUITS } from '../game/french.ts';
import { card as italian, DECK as ITALIAN } from '../game/neapolitan.ts';

export type AsinoName = 'asino' | 'uomo-nero';

const JACK = 11;
export const BLACK_MAN = JACK - 1;

const PACK = FRENCH.slice(0, SUITS.length * KING);

export function rankOf(name: AsinoName, id: number): number {
  if (name === 'asino') return italian(id).rank;
  const found = french(id);
  if (found.kind === 'joker') throw new Error('there are no jokers in this game');
  return found.rank;
}

export const DECKS: Readonly<Record<AsinoName, readonly { readonly id: number }[]>> = {
  asino: ITALIAN,
  'uomo-nero': PACK.filter(({ id }) => id === BLACK_MAN || rankOf('uomo-nero', id) !== JACK),
};
