import { type Better, chipsIn, COINS } from '../../game/betting.ts';
import { entry } from '../../game/errors.ts';
import { make } from '../dom.ts';

function chip(value: number): HTMLImageElement {
  const image = make('img', '', '');
  image.src = `/fiches/${String(value)}.svg`;
  image.alt = '';
  image.draggable = false;
  return image;
}

export function chipsOf(amount: number, coins: readonly number[]): HTMLSpanElement {
  const shown = make('span', 'chips', '');
  shown.append(...chipsIn(amount, coins).map(pile => {
    const stack = make('span', 'pile', '');
    stack.append(...pile.map(chip));
    return stack;
  }));
  return shown;
}

export function chips(amount: number): HTMLSpanElement {
  return chipsOf(amount, COINS);
}

export function saidBy(players: readonly Readonly<Better>[], seat: number): string {
  const { bet, standing } = entry(players, seat, 'player');
  if (standing === 'out') return bet > 0 ? 'lascia' : 'passa';
  return bet > 0 ? String(bet) : '';
}

export function amountOf(count: number): string {
  return count === 1 ? '1 fiche' : `${String(count)} fiches`;
}
