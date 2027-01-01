import { type Cut, PHONE } from '../phone.ts';
import { type Deck, FRENCH } from './decks.ts';

export function cardAddress(deck: Deck, file: string, cut: Cut): string {
  const large = FRENCH.decks.includes(deck) && matchMedia(PHONE).matches;
  return `/${deck.folder}/${large ? `${cut}/` : ''}${file}.webp`;
}
