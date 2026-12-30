import { entry } from '../../game/errors.ts';
import { potOf } from '../../pokerato/stakes.ts';
import { laidOf, type TableView } from '../../pokerato/table.ts';
import type { AnyView } from '../../views.ts';
import { chips, saidBy } from '../betting/chips.ts';
import { element, make, show } from '../dom.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { renderBoard as renderLaid } from '../scala40/board.ts';

function spot(view: AnyView, { players }: TableView, seat: number): HTMLElement {
  const { bet } = entry(players, seat, 'player');
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  if (bet > 0) shown.append(chips(bet));
  const word = saidBy(players, seat);
  if (word !== '') shown.append(make('span', 'word', word));
  return shown;
}

export function renderBoard(view: AnyView, table: TableView, mine: boolean): void {
  const { players, phase, outcome } = table;
  const pot = potOf(players);
  renderLaid(laidOf(table), mine, view.you !== null);
  show('felt', phase === 'bet');
  renew(element('spots', HTMLElement), phase === 'bet' ? players.map((_, seat) => spot(view, table, seat)) : []);
  renew(element('pot', HTMLElement), outcome === null ? [chips(pot), make('span', '', `piatto ${String(pot)}`)] : []);
}
