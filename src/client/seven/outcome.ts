import { entry } from '../../game/errors.ts';
import { isBroke } from '../../seven/deal.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';

function broke(view: AnyView, { players, quick, last, round }: TableView): string {
  if (quick || round === players.length) return '';
  if (!isBroke(players)) return last ? 'hanno ancora fiches solo i bot' : '';
  const left = players.findIndex(({ chips }) => chips > 0);
  return left === view.you ? 'gli altri non hanno più fiches' : `solo ${seatName(view, left)} ha ancora fiches`;
}

export function renderOutcome(view: AnyView, table: TableView): void {
  const { outcome, phase, players, quick, ready, round } = table;
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { counts, winners } = outcome;
  renderCounts(view, seats => [
    row('7½ con due carte', seats.map(seat => String(entry(counts, seat, 'count').royals))),
    row('mazzo', seats.map(seat => signed(entry(counts, seat, 'count').change))),
    row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
  ]);
  const final = { winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: broke(view, table) }, final, ready);
  else renderEnding(view, { title: 'mazzo finito', detail: quick ? '' : `mazzo ${String(round)} di ${String(players.length)}`, next: 'prossimo mazzo' }, null, ready);
}
