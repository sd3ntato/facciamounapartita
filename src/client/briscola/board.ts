import type { TableView } from '../../briscola/table.ts';
import { card as cardOf, suitName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';
import { renderPlayed } from '../trick/board.ts';

function renderStock({ stock, trump }: TableView): void {
  const turned = make('span', stock === 0 ? 'turned spent' : 'turned', '');
  turned.append(face(trump));
  renew(element('stock', HTMLElement), [turned, ...(stock > 1 ? [back()] : [])]);
  element('trump', HTMLElement).textContent = `briscola: ${suitName(cardOf(trump).suit)}`;
  element('left-over', HTMLElement).textContent = stock === 0 ? 'mazzo finito' : `mazzo ${String(stock)}`;
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderPlayed(view, table);
  renderStock(table);
}
