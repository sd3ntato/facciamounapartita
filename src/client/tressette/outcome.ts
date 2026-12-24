import { entry } from '../../game/errors.ts';
import { TARGET } from '../../tressette/score.ts';
import type { Count } from '../../tressette/state.ts';
import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { show } from '../dom.ts';
import { renderCounts, renderEnding, row } from '../ending.ts';
import { victory } from '../sides.ts';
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
  show('outcome', outcome !== null);
  if (outcome === null) return;
  const over = phase === 'over';
  renderCounts(view, firsts => [
    ...lines(firsts.map(seat => entry(outcome.counts, seat, 'count'))),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
  ]);
  renderEnding(view, over ? victory(view, outcome.winners) : `si arriva a ${String(TARGET)}`, over, ready);
}
