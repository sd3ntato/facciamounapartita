import type { TableView } from '../../belote/table.ts';
import { suitName } from '../../game/french.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { renderPlayed } from '../trick/board.ts';
import { meldName } from './naming.ts';

function saidBy(view: AnyView, { declared }: TableView): string {
  return view.seats.flatMap((_, seat) => {
    const melds = declared.filter(meld => meld.seat === seat).map(meldName);
    return melds.length === 0 ? [] : [`${seat === view.you ? 'tu' : seatName(view, seat)}: ${melds.join(', ')}`];
  }).join(' · ');
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { phase, trump, turned, bidder } = table;
  const choosing = phase === 'accept' || phase === 'passed';
  renderPlayed(view, table);
  renew(element('stock', HTMLElement), choosing ? [back(), face(turned)] : [back()]);
  element('trump', HTMLElement).textContent = trump === null ? '' : `briscola: ${suitName(trump)}`;
  element('namer', HTMLElement).textContent = bidder === null ? '' : bidder === view.you ? 'l’hai presa tu' : `l’ha presa ${seatName(view, bidder)}`;
  element('said', HTMLElement).textContent = saidBy(view, table);
}
