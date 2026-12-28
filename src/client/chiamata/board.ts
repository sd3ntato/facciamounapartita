import { partnerFor } from '../../chiamata/siding.ts';
import type { TableView } from '../../chiamata/table.ts';
import { entry } from '../../game/errors.ts';
import { cardName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { spotOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { renderPlayed } from '../trick/board.ts';
import { offerName } from './names.ts';

export function calling({ phase }: TableView): boolean {
  return phase === 'call' || phase === 'passed' || phase === 'name';
}

function spoken(view: AnyView, table: TableView, seat: number): HTMLElement[] {
  const { offer, passed } = entry(table.players, seat, 'player');
  if (offer === null && !passed) return [];
  const shown = make('span', ['offer', ...spotOf(view, seat)].join(' '), passed || offer === null ? 'passo' : offerName(offer));
  shown.classList.toggle('highest', table.best?.seat === seat);
  shown.dataset.key = String(seat);
  return [shown];
}

function role(view: AnyView, table: TableView): string[] {
  const { best, partner } = table;
  const { you } = view;
  if (best === null) return [];
  const known = partnerFor(table, you);
  const caller = best.seat === you ? 'chiami tu' : `chiama ${seatName(view, best.seat)}`;
  if (known === null) return [caller];
  if (known === best.seat) return best.seat === you ? ['giochi da solo'] : [caller, 'da solo'];
  if (known === you) return [caller, partner === null ? 'il compagno sei tu' : 'con te'];
  return [caller, `con ${seatName(view, known)}`];
}

function renderContract(view: AnyView, table: TableView): void {
  const { best, called } = table;
  renew(element('stock', HTMLElement), called === null ? [back()] : [back(), face(called)]);
  element('trump', HTMLElement).textContent = called === null ? '' : cardName(called);
  element('needed', HTMLElement).textContent = called === null || best === null ? '' : `servono ${String(best.points)} punti`;
  element('role', HTMLElement).replaceChildren(...(called === null ? [] : role(view, table)).flatMap(part => [make('span', '', part), ' ']));
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderPlayed(view, table);
  renderContract(view, table);
  renew(element('offers', HTMLElement), calling(table) ? table.players.flatMap((_, seat) => spoken(view, table, seat)) : []);
}
