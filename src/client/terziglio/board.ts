import { cardName } from '../../game/neapolitan.ts';
import { NEEDED } from '../../terziglio/score.ts';
import type { TableView } from '../../terziglio/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { spotOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { renderPlayed } from '../trick/board.ts';

export function bubble(view: AnyView, seat: number, said: string, highest: boolean): HTMLElement {
  const shown = make('span', ['offer', ...spotOf(view, seat)].join(' '), said);
  shown.classList.toggle('highest', highest);
  shown.dataset.key = String(seat);
  return shown;
}

function spoken(view: AnyView, table: TableView, seat: number): HTMLElement[] {
  const { offer, passed } = entry(table.players, seat, 'player');
  return offer === null && !passed ? [] : [bubble(view, seat, offer ?? 'passo', table.best?.seat === seat)];
}

function lying({ phase, monte, stock }: TableView): HTMLElement[] {
  if (phase === 'monte') return monte.map(face);
  return phase === 'call' || phase === 'passed' || phase === 'ask' || phase === 'repay' ? Array.from({ length: stock }, back) : [];
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { best, asked, phase, players, outcome } = table;
  const calling = phase === 'call' || phase === 'passed';
  renderPlayed(view, table);
  renew(element('stock', HTMLElement), [back()]);
  renew(element('monte', HTMLElement), outcome === null ? lying(table) : []);
  element('trump', HTMLElement).textContent = calling ? '' : best?.contract ?? '';
  element('needed', HTMLElement).textContent = calling || best === null ? '' : `${best.seat === view.you ? 'a te servono' : `a ${seatName(view, best.seat)} servono`} ${String(NEEDED)} punti`;
  element('role', HTMLElement).textContent = asked === null ? '' : `chiesto ${cardName(asked.card)}`;
  renew(element('offers', HTMLElement), calling ? players.flatMap((_, seat) => spoken(view, table, seat)) : []);
}
