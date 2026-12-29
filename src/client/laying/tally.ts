import { entry } from '../../game/errors.ts';
import { sideOf } from '../../game/sides.ts';
import type { AnyView } from '../../views.ts';
import type { Final } from '../boast.ts';
import { type Headline, renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { closedBy, victory } from '../sides.ts';

export interface Line<Count> {
  readonly label: string;
  readonly read: (count: Count) => number;
}

interface Scored<Count> {
  readonly phase: string;
  readonly quick: boolean;
  readonly ready: readonly number[];
  readonly sides: readonly { readonly score: number }[];
  readonly outcome: { readonly closer: number | null; readonly counts: readonly Count[]; readonly winners: readonly number[] } | null;
}

export interface Reading {
  readonly unclosed: string;
  readonly target: number;
}

function signed(value: number): string {
  return value > 0 ? `+${String(value)}` : String(value);
}

function headline(view: AnyView, closer: number | null, over: boolean, final: Final, { unclosed, target }: Reading): Headline {
  const closed = closer === null ? unclosed : closedBy(view, closer);
  if (over) return { title: victory(view, final), detail: closer === null ? closed : '' };
  return { title: closed, detail: `si arriva a ${String(target)}` };
}

export function renderTally<Count>(view: AnyView, { outcome, phase, quick, ready, sides }: Scored<Count>, lines: readonly Line<Count>[], reading: Reading): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { counts, closer, winners } = outcome;
  renderCounts(view, firsts => [
    ...lines.map(({ label, read }) => row(label, firsts.map(seat => {
      const value = read(entry(counts, sideOf(seat), 'count'));
      return value === 0 ? '0' : signed(value);
    }))),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(sides, sideOf(seat), 'side').score)))],
  ]);
  const final = { winners, points: view.seats.map((_, seat) => entry(sides, sideOf(seat), 'side').score) };
  const over = phase === 'over';
  renderEnding(view, headline(view, closer, over, final, reading), over ? final : null, ready);
}
