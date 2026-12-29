import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';

interface Piles {
  readonly stock: string;
  readonly pile: string;
  readonly top: readonly number[];
}

const HINTED = 3;

let draws = 0;
let drew = false;

function hint(drawing: boolean): void {
  if (drawing && !drew) draws += 1;
  drew = drawing;
  element('piles', HTMLElement).classList.toggle('hinting', drawing && draws <= HINTED);
}

export function renderStock(stock: string, drawing: boolean): void {
  const deck = element('stock', HTMLButtonElement);
  renew(deck, [back(), make('span', '', stock)]);
  deck.disabled = !drawing;
  hint(drawing);
}

export function renderPiles({ stock, pile, top }: Piles, drawing: boolean, reachable: boolean): void {
  renderStock(stock, drawing);
  const stack = make('span', 'stack', '');
  stack.append(...top.map(face));
  const discards = element('pile', HTMLButtonElement);
  renew(discards, [top.length === 0 ? make('span', 'slot', '') : stack, make('span', '', pile)]);
  discards.disabled = !reachable;
}
