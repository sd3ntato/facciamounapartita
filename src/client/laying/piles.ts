import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';

interface Piles {
  readonly stock: string;
  readonly pile: string;
  readonly top: readonly number[];
}

export function renderPiles({ stock, pile, top }: Piles, drawing: boolean, reachable: boolean): void {
  const deck = element('stock', HTMLButtonElement);
  renew(deck, [back(), make('span', '', stock)]);
  deck.disabled = !drawing;
  const stack = make('span', 'stack', '');
  stack.append(...top.map(face));
  const discards = element('pile', HTMLButtonElement);
  renew(discards, [top.length === 0 ? make('span', 'slot', '') : stack, make('span', '', pile)]);
  discards.disabled = !reachable;
}
