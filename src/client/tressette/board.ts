import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { back, face } from '../face.ts';
import { listed } from '../listing.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { renderPlayed } from '../trick/board.ts';
import { shownDraws } from './draws.ts';

function renderStock(view: AnyView, table: TableView): void {
  const left = back();
  left.classList.toggle('spent', table.stock === 0);
  renew(element('stock', HTMLElement), [left]);
  const dealtOut = table.players.length > 2;
  element('left-over', HTMLElement).textContent = dealtOut ? '' : table.stock === 0 ? 'mazzo finito' : `mazzo ${String(table.stock)}`;
  const draws = shownDraws(table, view.you);
  renew(element('drawn', HTMLElement), draws.map(({ card }) => face(card)));
  element('drawer', HTMLElement).textContent = draws.length === 0 ? '' : `${draws.length === 1 ? 'pescata' : 'pescate'} da ${listed(draws.map(({ seat }) => seatName(view, seat)))}`;
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderPlayed(view, table);
  renderStock(view, table);
}
