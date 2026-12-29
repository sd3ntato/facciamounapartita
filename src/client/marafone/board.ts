import { suitName } from '../../game/neapolitan.ts';
import type { TableView } from '../../marafone/table.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { back } from '../face.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { renderPlayed } from '../trick/board.ts';

export function renderBoard(view: AnyView, table: TableView): void {
  const { trump, namer, word, trick } = table;
  const [first] = trick;
  renderPlayed(view, table);
  renew(element('stock', HTMLElement), [back()]);
  element('trump', HTMLElement).textContent = trump === null ? '' : `briscola: ${suitName(trump)}`;
  element('namer', HTMLElement).textContent = trump === null ? '' : namer === view.you ? 'l’hai scelta tu' : `scelta da ${seatName(view, namer)}`;
  element('said', HTMLElement).textContent = word === null || first === undefined ? '' : `${first.seat === view.you ? 'tu' : seatName(view, first.seat)}: ${word}`;
}
