import { type Cut, PHONE } from '../phone.ts';
import { type Deck, FRENCH } from './decks.ts';
import { savedTaste } from './tastes.ts';

export const WHOLE = 'yes';

export function onPhone(): boolean {
  return matchMedia(PHONE).matches;
}

export function savedWhole(): boolean {
  return savedTaste('whole') === WHOLE;
}

export function cardAddress(deck: Deck, file: string, cut: Cut): string {
  const large = FRENCH.decks.includes(deck) && onPhone() && !savedWhole();
  return `/${deck.folder}/${large ? `${cut}/` : ''}${file}.webp`;
}
