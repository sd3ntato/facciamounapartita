import { entry } from '../../game/errors.ts';
import { TARGET } from '../../machiavelli/score.ts';
import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView } from '../../views.ts';
import { ownFirst, renderEnding, showOutcome } from '../ending.ts';
import { listRow, renderRows, row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { closedBy, victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { closer, penalties, winners } = outcome;
  const seats = ownFirst(players.map((_, seat) => seat), seat => seat === view.you);
  const names = seats.map(seat => seatName(view, seat));
  const left = seats.map(seat => signed(entry(penalties, seat, 'penalty')));
  const totals = quick ? null : seats.map(seat => String(entry(players, seat, 'player').score));
  if (seats.length === 2) renderRows([row('', names), row('carte in mano', left), ...totals === null ? [] : [row('totale', totals)]], 'facing');
  else renderRows([listRow('', ['carte in mano', ...totals === null ? [] : ['totale']]), ...names.map((name, index) => listRow(name, [entry(left, index, 'penalty'), ...totals === null ? [] : [entry(totals, index, 'total')]]))], 'listed');
  const closed = closer === null ? 'mazzo finito, nessuno può più calare' : closedBy(view, closer);
  const over = phase === 'over';
  const final = { winners, points: null };
  renderEnding(view, over ? { title: victory(view, final), detail: closer === null ? closed : '' } : { title: closed, detail: `si finisce a ${String(TARGET)}, vince chi ne ha meno` }, over ? final : null, ready);
}
