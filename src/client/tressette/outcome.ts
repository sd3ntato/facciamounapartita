import { entry } from '../../game/errors.ts';
import { TARGET } from '../../tressette/score.ts';
import type { Count } from '../../tressette/state.ts';
import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { handOver, victory } from '../sides.ts';
import { written } from './written.ts';

function lines(counts: readonly Count[]): HTMLTableRowElement[] {
  return [
    row('carte', counts.map(({ thirds }) => written(thirds))),
    row('ultima presa', counts.map(({ last }) => (last ? '1' : '0'))),
    row('accusi', counts.map(({ called }) => String(called))),
    row('mano', counts.map(({ points }) => `+${String(points)}`)),
  ];
}

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, firsts => [
    ...lines(firsts.map(seat => entry(outcome.counts, seat, 'count'))),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
  ]);
  const final = { winners: outcome.winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
  else renderEnding(view, handOver(TARGET), null, ready);
}
