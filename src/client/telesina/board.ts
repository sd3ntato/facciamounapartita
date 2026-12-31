import { entry } from '../../game/errors.ts';
import type { TableView } from '../../telesina/table.ts';
import type { AnyView } from '../../views.ts';
import { chips } from '../betting/chips.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { handName } from './names.ts';

function wordOf({ players, phase, award }: TableView, seat: number): string {
  const { standing, bet } = entry(players, seat, 'player');
  if (standing === 'out') return 'lascia';
  if (award !== null || standing === 'waiting' || phase === 'gather') return '';
  return bet > 0 ? String(bet) : 'parola';
}

function spot(view: AnyView, table: TableView, seat: number): HTMLElement {
  const { open, covered, bet, standing } = entry(table.players, seat, 'player');
  const own = seat === view.you;
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  shown.classList.toggle('beaten', standing === 'out' || (table.award !== null && table.award.seat !== seat));
  if (!own) {
    const row = make('span', 'shown', '');
    row.append(...open.map(face));
    shown.append(row);
  }
  if (bet > 0) shown.append(chips(bet));
  const word = covered === 0 ? handName(open, table) : wordOf(table, seat);
  if (word !== '') shown.append(make('span', 'word', word));
  return shown;
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { players, pot, outcome } = table;
  const lying = outcome === null;
  renew(element('stock', HTMLElement), [back()]);
  renew(element('spots', HTMLElement), lying ? players.map((_, seat) => spot(view, table, seat)) : []);
  renew(element('pot', HTMLElement), lying && pot > 0 ? [chips(pot), make('span', '', `piatto ${String(pot)}`)] : []);
}

export function renderCovered({ hand }: TableView): void {
  const [covered] = hand ?? [];
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('covered', shown.dataset.card === String(covered));
}
