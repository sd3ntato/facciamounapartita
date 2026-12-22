import type { TableView } from '../../briscola/table.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { suitName } from './face.ts';
import { thrown } from './throwing.ts';

function renderStock({ stock, trump }: TableView): void {
  const turned = make('span', stock === 0 ? 'turned spent' : 'turned', '');
  turned.append(face(trump));
  element('stock', HTMLElement).replaceChildren(turned, ...(stock > 1 ? [back()] : []));
  element('trump', HTMLElement).textContent = `briscola: ${suitName(trump)}`;
  element('left-over', HTMLElement).textContent = stock === 0 ? 'mazzo finito' : `mazzo ${String(stock)}`;
}

function renderTrick(view: AnyView, { trick, taker }: TableView): void {
  const own = thrown();
  const lying = own === null || view.you === null ? trick : [...trick, { seat: view.you, card: own }];
  element('trick', HTMLElement).replaceChildren(...lying.map(({ seat, card }) => {
    const shown = face(card);
    shown.classList.add(sideOf(view, seat));
    shown.classList.toggle('beaten', taker !== null && taker !== seat);
    return shown;
  }));
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderStock(table);
  renderTrick(view, table);
}
