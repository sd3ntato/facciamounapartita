import type { TableView } from '../../scala40/table.ts';
import type { View } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { seatName } from '../seat.ts';

function headline(view: View<TableView>, table: TableView): string {
  if (table.phase === 'over') return table.winner === null ? 'nessuno è rimasto in gioco' : `ha vinto ${seatName(view, table.winner)}`;
  const closer = table.outcome?.closer ?? null;
  if (closer !== null) return `${seatName(view, closer)} ha chiuso`;
  return table.stock === 0 ? 'il tallone è finito' : 'nessuno può più chiudere';
}

export function renderOutcome(view: View<TableView>, table: TableView): void {
  const finished = table.phase === 'scored' || table.phase === 'over';
  show('outcome', finished && table.outcome !== null);
  if (!finished || table.outcome === null) return;
  const { penalties } = table.outcome;
  element('scores', HTMLOListElement).replaceChildren(...table.players.map((held, index) => {
    const lost = penalties[index];
    if (lost === undefined) throw new Error(`seat ${String(index)} has no penalty`);
    const item = make('li', '', seatName(view, index));
    item.append(make('span', '', `+${String(lost)} · totale ${String(held.score)}${held.out ? ' · fuori' : ''}`));
    return item;
  }));
  element('winner', HTMLParagraphElement).textContent = headline(view, table);
  element('next', HTMLButtonElement).textContent = table.phase === 'over' ? 'nuova partita' : 'prossima mano';
  show('next', view.you !== null);
  show('support', table.phase === 'over');
}
