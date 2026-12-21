import type { TableView } from '../views.ts';
import { placePiles } from './area.ts';
import { element, make } from './dom.ts';
import { back, face } from './face.ts';

function stacked(top: number, beneath: number | null): HTMLElement {
  const stack = make('span', 'stack', '');
  stack.append(...(beneath === null ? [] : [face(beneath, null)]), face(top, null));
  return stack;
}

export function renderPiles(table: TableView, drawing: boolean): void {
  const stock = element('stock', HTMLButtonElement);
  stock.replaceChildren(back(), make('span', '', `tallone ${String(table.stock)}`));
  stock.disabled = !drawing;
  const pile = element('pile', HTMLButtonElement);
  pile.replaceChildren(table.discard === null ? make('span', 'slot', '') : stacked(table.discard, table.beneath), make('span', '', 'pozzo'));
  pile.disabled = !drawing;
  placePiles();
}
