import { LIMIT } from '../../scala40/score.ts';
import type { TableView } from '../../scala40/table.ts';
import type { View } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { renderEnding } from '../ending.ts';
import { seatName } from '../seat.ts';
import { victory } from '../sides.ts';

function headline(view: View<TableView>, table: TableView): string {
  if (table.phase === 'over') return table.winner === null ? 'nessuno è rimasto in gioco' : victory(view, [table.winner]);
  const closer = table.outcome?.closer ?? null;
  const unclosed = table.stock === 0 ? 'il mazzo è finito' : 'nessuno può più chiudere';
  return `${closer === null ? unclosed : `${seatName(view, closer)} ha chiuso`} · a ${String(LIMIT)} si è fuori`;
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
  renderEnding(view, headline(view, table), table.phase === 'over', table.ready);
}
