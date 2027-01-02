import { entry } from '../../game/errors.ts';
import { LIMIT } from '../../scala40/score.ts';
import type { TableView } from '../../scala40/table.ts';
import type { View } from '../../views.ts';
import { type Headline, ownFirst, renderEnding, showOutcome } from '../ending.ts';
import { listRow, renderRows, row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { closedBy, victory } from '../sides.ts';
import { signed } from '../signed.ts';

function headline(view: View<TableView>, table: TableView): Headline {
  if (table.phase === 'over') return { title: table.winner === null && !table.quick ? 'nessuno è rimasto in gioco' : victory(view, { winners: table.winner === null ? [] : [table.winner], points: null }), detail: '' };
  const closer = table.outcome?.closer ?? null;
  const unclosed = table.stock === 0 ? 'il mazzo è finito' : 'nessuno può più chiudere';
  return { title: closer === null ? unclosed : closedBy(view, closer), detail: `a ${String(LIMIT)} si è fuori` };
}

function rows(view: View<TableView>, { players, quick }: TableView, penalties: readonly number[]): HTMLTableRowElement[] {
  const seats = ownFirst(players.map((_, seat) => seat), seat => seat === view.you);
  const names = seats.map(seat => seatName(view, seat));
  const lost = seats.map(seat => signed(entry(penalties, seat, 'penalty')));
  const totals = seats.map(seat => {
    const { score, out } = entry(players, seat, 'player');
    return `${String(score)}${out ? ' · fuori' : ''}`;
  });
  if (quick) return seats.length === 2 ? [row('', names), row('penalità', lost)] : [listRow('', ['penalità']), ...names.map((name, index) => listRow(name, [entry(lost, index, 'penalty')]))];
  if (seats.length === 2) return [row('', names), row('mano', lost), row('totale', totals)];
  return [listRow('', ['mano', 'totale']), ...names.map((name, index) => listRow(name, [entry(lost, index, 'penalty'), entry(totals, index, 'total')]))];
}

export function renderOutcome(view: View<TableView>, table: TableView): void {
  const { outcome, phase, winner, ready } = table;
  const finished = (phase === 'scored' || phase === 'over') && outcome !== null;
  showOutcome(finished);
  if (!finished) return;
  renderRows(rows(view, table, outcome.penalties), view.seats.length === 2 ? 'facing' : 'listed');
  renderEnding(view, headline(view, table), phase === 'over' ? { winners: winner === null ? [] : [winner], points: null } : null, ready);
}
