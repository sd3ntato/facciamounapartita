import type { PlayerView, TableView } from '../../bestia/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { amountOf, chips } from '../betting/chips.ts';
import { renderTurned } from '../briscola/board.ts';
import { element, make } from '../dom.ts';
import { spotOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { signed } from '../signed.ts';
import { renderPlayed } from '../trick/board.ts';

function spoken({ standing, changed }: PlayerView): string {
  if (standing === 'in') return changed ? 'cambia e gioca' : 'gioca';
  return standing === 'waiting' ? '' : 'passa';
}

function wordFor({ phase, players, result }: TableView, seat: number): string {
  if (result !== null) {
    const change = entry(result.changes, seat, 'change');
    if (result.fallen.includes(seat)) return `bestia ${signed(change)}`;
    return change === 0 ? '' : signed(change);
  }
  return phase === 'speak' || phase === 'offer' ? spoken(entry(players, seat, 'player')) : '';
}

function label(view: AnyView, table: TableView, seat: number): HTMLElement[] {
  const word = wordFor(table, seat);
  if (word === '') return [];
  const shown = make('span', ['offer', ...spotOf(view, seat)].join(' '), word);
  shown.dataset.key = String(seat);
  shown.classList.toggle('highest', table.result === null ? table.players[seat]?.standing === 'in' : (table.result.changes[seat] ?? 0) > 0);
  return [shown];
}

export function renderBoard(view: AnyView, table: TableView): void {
  renderPlayed(view, table);
  renderTurned(table);
  renew(element('pot', HTMLElement), table.outcome === null && table.pot > 0 ? [chips(table.pot)] : []);
  element('pot-name', HTMLElement).textContent = table.outcome === null ? `piatto: ${amountOf(table.pot)}` : '';
  renew(element('offers', HTMLElement), table.outcome === null ? table.players.flatMap((_, seat) => label(view, table, seat)) : []);
}
