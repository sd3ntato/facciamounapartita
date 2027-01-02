import { entry } from '../../game/errors.ts';
import { TARGET } from '../../marafone/play.ts';
import type { TableView } from '../../marafone/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { handOver, victory } from '../sides.ts';
import { lines } from '../tressette/outcome.ts';

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, firsts => [
    ...lines(firsts.map(seat => entry(outcome.counts, seat, 'count')), 'maraffa'),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
  ]);
  const final = { winners: outcome.winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
  else renderEnding(view, handOver(`si arriva a ${String(TARGET)}`), null, ready);
}
