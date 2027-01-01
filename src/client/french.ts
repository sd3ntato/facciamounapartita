import { entry } from '../game/errors.ts';
import { card, DECK, isPinella, suitName } from '../game/french.ts';
import type { Cut } from '../phone.ts';
import { cardAddress } from './cutting.ts';
import { chosenDeck, FRENCH } from './decks.ts';
import { make } from './dom.ts';
import { face } from './face.ts';
import type { Picture } from './page.ts';

const SUIT_FILES = ['S', 'H', 'D', 'C'] as const;
const NAMES = new Map([[1, 'A'], [11, 'J'], [12, 'Q'], [13, 'K'], [14, 'A']]);
const BLACK = [0, 3] as const;
const JOKER_FILES = 2;

function rankName(rank: number): string {
  return NAMES.get(rank) ?? String(rank);
}

function pictured(id: number, cut: Cut): Picture {
  const held = card(id);
  const address = (file: string): string => cardAddress(chosenDeck(FRENCH), file, cut);
  if (isPinella(id)) {
    const suit = entry(BLACK, (id - DECK.length) % BLACK.length, 'suit');
    return { src: address(`2${SUIT_FILES[suit]}`), alt: `pinella di ${suitName(suit)}` };
  }
  if (held.kind === 'joker') return { src: address(`Joker${String(id % JOKER_FILES + 1)}`), alt: 'jolly' };
  return { src: address(`${rankName(held.rank)}${SUIT_FILES[held.suit]}`), alt: `${rankName(held.rank)} di ${suitName(held.suit)}` };
}

export function picture(id: number): Picture {
  return pictured(id, 'hand');
}

export function pictureInColumn(id: number): Picture {
  return pictured(id, 'column');
}

export function standing(id: number, stands: number | null): HTMLSpanElement {
  const shown = face(id);
  if (stands !== null) shown.append(make('small', 'stands', rankName(stands)));
  return shown;
}
