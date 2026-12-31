import type { Count } from '../../burraco/state.ts';
import { IDLE_TURNS, LEFT_IN_STOCK } from '../../burraco/play.ts';
import { TARGET } from '../../burraco/score.ts';
import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { type Line, renderTally } from '../laying/tally.ts';

const HALVED = 'metà al compagno';

const LINES: readonly Line<Count>[] = [
  { label: 'carte calate', read: ({ cards }) => cards },
  { label: 'burrachi puliti', read: ({ clean }) => clean },
  { label: 'burrachi sporchi', read: ({ dirty }) => dirty },
  { label: 'chiusura', read: ({ closing }) => closing },
  { label: 'senza pozzetto', read: ({ potless }) => -potless },
  { label: 'carte in mano', read: ({ held }) => -held },
  { label: HALVED, read: ({ shared }) => -shared },
  { label: 'mano', read: ({ points }) => points },
];

export function renderOutcome(view: AnyView, table: TableView): void {
  const unclosed = table.stock > LEFT_IN_STOCK ? `${String(IDLE_TURNS)} turni senza pescare: la mano finisce` : 'mazzo finito, nessuno ha chiuso';
  renderTally(view, table, LINES.filter(({ label }) => table.alone !== null || label !== HALVED), { unclosed, target: TARGET });
}
