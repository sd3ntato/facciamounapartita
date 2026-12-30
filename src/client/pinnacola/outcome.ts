import { targetOf } from '../../pinnacola/score.ts';
import type { Count } from '../../pinnacola/state.ts';
import type { TableView } from '../../pinnacola/table.ts';
import type { Variant } from '../../pinnacola/variant.ts';
import type { AnyView } from '../../views.ts';
import { type Line, renderTally } from '../laying/tally.ts';

function linesFor({ name }: Variant, counts: readonly Count[]): readonly Line<Count>[] {
  return [
    { label: 'carte calate', read: ({ cards }) => cards },
    { label: name === 'pinella' ? 'seste' : 'pinnacola pulita', read: ({ doubled }) => doubled },
    { label: 'poker', read: ({ pokers }) => pokers },
    { label: 'chiusura', read: ({ closing }) => closing },
    { label: 'carte in mano', read: ({ held }) => -held },
    ...counts.some(({ unlaid }) => unlaid > 0) ? [{ label: 'niente calato', read: ({ unlaid }: Count) => -unlaid }] : [],
    { label: 'mano', read: ({ points }) => points },
  ];
}

export function renderOutcome(variant: Variant, view: AnyView, table: TableView): void {
  const counts = table.outcome?.counts ?? [];
  const grand = counts.some(count => count.grand > 0);
  const lines = linesFor(variant, counts);
  const whole: Line<Count> = { label: variant.name === 'pinella' ? 'scala reale' : 'pinnacolone', read: count => count.grand };
  renderTally(view, table, grand ? [whole, ...lines] : lines, { unclosed: 'mazzo finito, nessuno ha chiuso', target: targetOf(variant, table.players.length) });
}
