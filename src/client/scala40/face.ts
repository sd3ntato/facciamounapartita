import { card, isJoker } from '../../scala40/cards.ts';
import { make } from '../dom.ts';
import { face } from '../face.ts';
import type { Picture } from '../page.ts';

const SUIT_NAMES = ['picche', 'cuori', 'quadri', 'fiori'] as const;
const SUIT_FILES = ['S', 'H', 'D', 'C'] as const;
const NAMES = new Map([[1, 'A'], [11, 'J'], [12, 'Q'], [13, 'K'], [14, 'A']]);
const JOKER_FILES = 2;

function rankName(rank: number): string {
  return NAMES.get(rank) ?? String(rank);
}

export function picture(id: number): Picture {
  const held = card(id);
  if (held.kind === 'joker') return { src: `cards/Joker${String(id % JOKER_FILES + 1)}.webp`, alt: 'jolly' };
  return { src: `cards/${rankName(held.rank)}${SUIT_FILES[held.suit]}.webp`, alt: `${rankName(held.rank)} di ${SUIT_NAMES[held.suit]}` };
}

export function standing(id: number, represents: number | null): HTMLSpanElement {
  const shown = face(id);
  if (represents !== null && isJoker(id)) shown.append(make('small', 'stands', rankName(represents)));
  return shown;
}
