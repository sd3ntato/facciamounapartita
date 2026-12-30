import { entry } from '../../game/errors.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready, round }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { counts, winners } = outcome;
  renderCounts(view, seats => [
    row('7½ con due carte', seats.map(seat => String(entry(counts, seat, 'count').royals))),
    row('mazzo', seats.map(seat => signed(entry(counts, seat, 'count').change))),
    row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
  ]);
  const final = { winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
  else renderEnding(view, { title: 'mazzo finito', detail: quick ? '' : `mazzo ${String(round)} di ${String(players.length)}` }, null, ready);
}
