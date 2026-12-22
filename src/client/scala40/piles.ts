import type { TableView } from '../../scala40/table.ts';
import { placePiles } from './felt.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';

function stacked(top: number, beneath: number | null): HTMLElement {
  const stack = make('span', 'stack', '');
  stack.append(...(beneath === null ? [] : [face(beneath)]), face(top));
  return stack;
}

export function renderPiles(table: TableView, drawing: boolean): void {
  const stock = element('stock', HTMLButtonElement);
  renew(stock, [back(), make('span', '', `tallone ${String(table.stock)}`)]);
  stock.disabled = !drawing;
  const pile = element('pile', HTMLButtonElement);
  renew(pile, [table.discard === null ? make('span', 'slot', '') : stacked(table.discard, table.beneath), make('span', '', 'pozzo')]);
  pile.disabled = !drawing;
  placePiles();
}
