import { sideOf, type Count } from '../../burraco/state.ts';
import { IDLE_TURNS, LEFT_IN_STOCK } from '../../burraco/play.ts';
import { TARGET } from '../../burraco/score.ts';
import type { TableView } from '../../burraco/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import type { Final } from '../boast.ts';
import { type Headline, renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { closedBy, victory } from '../sides.ts';

function signed(value: number): string {
  return value > 0 ? `+${String(value)}` : String(value);
}

function lines(counts: readonly Count[]): HTMLTableRowElement[] {
  const listed: [string, (count: Count) => number][] = [
    ['carte calate', ({ cards }) => cards],
    ['burrachi puliti', ({ clean }) => clean],
    ['burrachi sporchi', ({ dirty }) => dirty],
    ['chiusura', ({ closing }) => closing],
    ['senza pozzetto', ({ potless }) => -potless],
    ['carte in mano', ({ held }) => -held],
    ['mano', ({ points }) => points],
  ];
  return listed.map(([label, read]) => row(label, counts.map(count => (read(count) === 0 ? '0' : signed(read(count))))));
}

function headline(view: AnyView, { outcome, phase, stock }: TableView, final: Final): Headline {
  if (outcome === null) throw new Error('an ended hand has no outcome');
  const unclosed = stock > LEFT_IN_STOCK ? `${String(IDLE_TURNS)} turni senza pescare: la mano finisce` : 'mazzo finito, nessuno ha chiuso';
  const closed = outcome.closer === null ? unclosed : closedBy(view, outcome.closer);
  if (phase === 'over') return { title: victory(view, final), detail: outcome.closer === null ? closed : '' };
  return { title: closed, detail: `si arriva a ${String(TARGET)}` };
}

export function renderOutcome(view: AnyView, table: TableView): void {
  const { outcome, phase, quick, ready, sides } = table;
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, firsts => [
    ...lines(firsts.map(seat => entry(outcome.counts, sideOf(seat), 'count'))),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(sides, sideOf(seat), 'side').score)))],
  ]);
  const points = view.seats.map((_, seat) => entry(sides, sideOf(seat), 'side').score);
  const final = { winners: outcome.winners, points };
  renderEnding(view, headline(view, table, final), phase === 'over' ? final : null, ready);
}
