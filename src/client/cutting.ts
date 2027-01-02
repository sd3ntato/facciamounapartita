import { type Cut, PHONE } from '../phone.ts';
import { type Deck, FRENCH } from './decks.ts';

const WHOLE_KEY = 'scala40-whole-cards';

export function onPhone(): boolean {
  return matchMedia(PHONE).matches;
}

export function savedWhole(): boolean {
  return localStorage.getItem(WHOLE_KEY) !== null;
}

export function saveWhole(whole: boolean): void {
  if (whole) localStorage.setItem(WHOLE_KEY, 'yes');
  else localStorage.removeItem(WHOLE_KEY);
}

export function cardAddress(deck: Deck, file: string, cut: Cut): string {
  const large = FRENCH.decks.includes(deck) && onPhone() && !savedWhole();
  return `/${deck.folder}/${large ? `${cut}/` : ''}${file}.webp`;
}
