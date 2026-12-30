import { entry } from '../game/errors.ts';
import { card, DECK, isPinella } from '../game/french.ts';
import { chosenDeck, FRENCH } from './decks.ts';
import { make } from './dom.ts';
import { face } from './face.ts';
import type { Picture } from './page.ts';

const SUIT_NAMES = ['picche', 'cuori', 'quadri', 'fiori'] as const;
const SUIT_FILES = ['S', 'H', 'D', 'C'] as const;
const NAMES = new Map([[1, 'A'], [11, 'J'], [12, 'Q'], [13, 'K'], [14, 'A']]);
const BLACK = [0, 3] as const;
const JOKER_FILES = 2;

function rankName(rank: number): string {
  return NAMES.get(rank) ?? String(rank);
}

export function picture(id: number): Picture {
  const held = card(id);
  const { folder } = chosenDeck(FRENCH);
  if (isPinella(id)) {
    const suit = entry(BLACK, (id - DECK.length) % BLACK.length, 'suit');
    return { src: `${folder}/2${SUIT_FILES[suit]}.webp`, alt: `pinella di ${SUIT_NAMES[suit]}` };
  }
  if (held.kind === 'joker') return { src: `${folder}/Joker${String(id % JOKER_FILES + 1)}.webp`, alt: 'jolly' };
  return { src: `${folder}/${rankName(held.rank)}${SUIT_FILES[held.suit]}.webp`, alt: `${rankName(held.rank)} di ${SUIT_NAMES[held.suit]}` };
}

export function standing(id: number, stands: number | null): HTMLSpanElement {
  const shown = face(id);
  if (stands !== null) shown.append(make('small', 'stands', rankName(stands)));
  return shown;
}
