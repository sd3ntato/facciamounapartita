import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { laying, unfinished, UNFINISHED } from '../laying/laying.ts';
import { seatStatus } from '../seat.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'over') return 'partita finita';
  if (table.phase === 'scored') return 'mano finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca dal mazzo o prendi gli scarti';
  if (unfinished()) return UNFINISHED;
  if (laying.staged.length > 0) return 'si calano quando scarti';
  const other = table.barred !== null && table.hand?.includes(table.barred) === true ? 'un’altra' : 'una';
  return `trascina le carte sul tavolo, poi ${other} sugli scarti`;
}
