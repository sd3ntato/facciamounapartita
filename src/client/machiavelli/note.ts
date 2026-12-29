import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { finished, played, untouched } from './arranging.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'over') return 'partita finita';
  if (table.phase === 'scored') return 'mano finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (finished(table)) return 'tutto a posto: puoi finire il turno';
  if (played(table) > 0) return 'ogni gruppo dev’essere una scala o un tris';
  if (!untouched(table)) return 'metti giù almeno una carta tua, oppure pesca';
  return table.stock === 0 ? 'mazzo finito: cala una carta, o tocca il mazzo per passare' : 'tocca a te: cala almeno una carta, oppure pesca';
}
