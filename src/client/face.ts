import { card, type Suit } from '../game/cards.ts';
import { make } from './dom.ts';

const SUITS = ['♠', '♥', '♦', '♣'] as const;
const SUIT_NAMES = ['picche', 'cuori', 'quadri', 'fiori'] as const;
const RED: readonly Suit[] = [1, 2];
const NAMES = new Map([[1, 'A'], [11, 'J'], [12, 'Q'], [13, 'K'], [14, 'A']]);

export function rankName(rank: number): string {
  return NAMES.get(rank) ?? String(rank);
}

export function face<K extends 'span' | 'button'>(tag: K, id: number, represents: number | null): HTMLElementTagNameMap[K] {
  const held = card(id);
  const shown = make(tag, 'card', '');
  if (held.kind === 'joker') {
    shown.classList.add('joker');
    shown.append(make('b', '', '★'), make('small', '', represents === null ? 'jolly' : rankName(represents)));
    return shown;
  }
  shown.classList.toggle('red', RED.includes(held.suit));
  shown.append(make('b', '', rankName(held.rank)), make('small', '', SUITS[held.suit]));
  shown.setAttribute('aria-label', `${rankName(held.rank)} di ${SUIT_NAMES[held.suit]}`);
  return shown;
}
