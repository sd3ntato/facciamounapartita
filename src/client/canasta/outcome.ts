import { TARGET } from '../../canasta/score.ts';
import type { Count } from '../../canasta/state.ts';
import type { TableView } from '../../canasta/table.ts';
import type { AnyView } from '../../views.ts';
import { type Line, renderTally } from '../laying/tally.ts';

const LINES: readonly Line<Count>[] = [
  { label: 'carte calate', read: ({ cards }) => cards },
  { label: 'canaste naturali', read: ({ natural }) => natural },
  { label: 'canaste miste', read: ({ mixed }) => mixed },
  { label: 'tre rossi', read: ({ threes }) => threes },
  { label: 'chiusura', read: ({ closing }) => closing },
  { label: 'carte in mano', read: ({ held }) => -held },
  { label: 'mano', read: ({ points }) => points },
];

export function renderOutcome(view: AnyView, table: TableView): void {
  renderTally(view, table, LINES, { unclosed: 'mazzo finito, nessuno ha chiuso', target: TARGET });
}
