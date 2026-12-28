import { entry } from '../../game/errors.ts';
import { targetOf } from '../../scopa/score.ts';
import type { Count } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { handOver, victory } from '../sides.ts';

function best(values: readonly number[]): string[] {
  const top = Math.max(...values);
  const alone = values.filter(value => value === top).length === 1;
  return values.map(value => (alone && value === top ? `${String(value)} ✓` : String(value)));
}

function lines(counts: readonly Count[], totals: readonly number[] | null): HTMLTableRowElement[] {
  return [
    row('carte', best(counts.map(({ cards }) => cards))),
    row('denari', best(counts.map(({ coins }) => coins))),
    row('settebello', counts.map(({ settebello }) => (settebello ? '✓' : ''))),
    row('primiera', best(counts.map(({ primiera }) => primiera ?? 0))),
    row('scope', counts.map(({ sweeps }) => String(sweeps))),
    row('punti', counts.map(({ points }) => `+${String(points)}`)),
    ...totals === null ? [] : [row('totale', totals.map(String))],
  ];
}

export function renderOutcome(view: AnyView, { game, outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, firsts => lines(firsts.map(seat => entry(outcome.counts, seat, 'count')), quick ? null : firsts.map(seat => entry(players, seat, 'player').score)));
  const final = { winners: outcome.winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
  else renderEnding(view, handOver(`si arriva a ${String(targetOf(game))}`), null, ready);
}
