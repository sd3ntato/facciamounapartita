import { card } from '../game/cards.ts';
import { make } from './dom.ts';

const SUIT_NAMES = ['picche', 'cuori', 'quadri', 'fiori'] as const;
const SUIT_FILES = ['S', 'H', 'D', 'C'] as const;
const NAMES = new Map([[1, 'A'], [11, 'J'], [12, 'Q'], [13, 'K'], [14, 'A']]);
const JOKER_FILES = 2;

export function rankName(rank: number): string {
  return NAMES.get(rank) ?? String(rank);
}

function picture(id: number): HTMLImageElement {
  const held = card(id);
  const image = make('img', '', '');
  image.draggable = false;
  if (held.kind === 'joker') {
    image.src = `cards/Joker${String(id % JOKER_FILES + 1)}.webp`;
    image.alt = 'jolly';
    return image;
  }
  image.src = `cards/${rankName(held.rank)}${SUIT_FILES[held.suit]}.webp`;
  image.alt = `${rankName(held.rank)} di ${SUIT_NAMES[held.suit]}`;
  return image;
}

export function face<K extends 'span' | 'button'>(tag: K, id: number, represents: number | null): HTMLElementTagNameMap[K] {
  const shown = make(tag, 'card', '');
  shown.append(picture(id));
  if (represents !== null && card(id).kind === 'joker') shown.append(make('small', 'stands', rankName(represents)));
  return shown;
}

export function back(): HTMLSpanElement {
  return make('span', 'back', '');
}
