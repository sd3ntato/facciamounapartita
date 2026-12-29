import { card, cardName } from '../game/neapolitan.ts';
import { chosenDeck } from './decks.ts';
import type { Picture } from './page.ts';

const SUIT_FILES = ['D', 'C', 'S', 'B'] as const;

export function picture(id: number): Picture {
  const { suit, rank } = card(id);
  return { src: `${chosenDeck().folder}/${SUIT_FILES[suit]}${String(rank)}.webp`, alt: cardName(id) };
}
