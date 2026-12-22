import type { TableView } from '../../briscola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { suitName } from '../neapolitan.ts';
import { renew } from '../renewing.ts';
import { wonPile } from '../won.ts';
import { thrown } from './throwing.ts';

function renderStock({ stock, trump }: TableView): void {
  const turned = make('span', stock === 0 ? 'turned spent' : 'turned', '');
  turned.append(face(trump));
  renew(element('stock', HTMLElement), [turned, ...(stock > 1 ? [back()] : [])]);
  element('trump', HTMLElement).textContent = `briscola: ${suitName(trump)}`;
  element('left-over', HTMLElement).textContent = stock === 0 ? 'mazzo finito' : `mazzo ${String(stock)}`;
}

function renderTrick(view: AnyView, { trick, taker }: TableView): void {
  const own = thrown();
  const lying = own === null || view.you === null ? trick : [...trick, { seat: view.you, card: own }];
  renew(element('trick', HTMLElement), lying.map(({ seat, card }) => {
    const shown = face(card);
    shown.classList.add(sideOf(view, seat));
    shown.classList.toggle('beaten', taker !== null && taker !== seat);
    return shown;
  }));
}

function renderOwn({ you }: AnyView, { players }: TableView): void {
  renew(element('own-won', HTMLElement), you === null ? [] : wonPile(you, entry(players, you, 'player').tricks, []));
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderOwn(view, table);
  renderStock(table);
  renderTrick(view, table);
}
