import { entry } from '../../game/errors.ts';
import { TARGET } from '../../scopa/score.ts';
import type { Count } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { show } from '../dom.ts';
import { renderCounts, renderEnding, row } from '../ending.ts';
import { victory } from '../sides.ts';

function best(values: readonly number[]): string[] {
  const top = Math.max(...values);
  const alone = values.filter(value => value === top).length === 1;
  return values.map(value => (alone && value === top ? `${String(value)} ✓` : String(value)));
}

function lines(counts: readonly Count[], totals: readonly number[]): HTMLTableRowElement[] {
  return [
    row('carte', best(counts.map(({ cards }) => cards))),
    row('denari', best(counts.map(({ coins }) => coins))),
    row('settebello', counts.map(({ settebello }) => (settebello ? '✓' : ''))),
    row('primiera', best(counts.map(({ primiera }) => primiera ?? 0))),
    row('scope', counts.map(({ sweeps }) => String(sweeps))),
    row('punti', counts.map(({ points }) => `+${String(points)}`)),
    row('totale', totals.map(String)),
  ];
}

export function renderOutcome(view: AnyView, { outcome, phase, players, ready }: TableView): void {
  show('outcome', outcome !== null);
  if (outcome === null) return;
  const over = phase === 'over';
  renderCounts(view, firsts => lines(firsts.map(seat => entry(outcome.counts, seat, 'count')), firsts.map(seat => entry(players, seat, 'player').score)));
  renderEnding(view, over ? victory(view, outcome.winners) : `si arriva a ${String(TARGET)}`, over, ready);
}
