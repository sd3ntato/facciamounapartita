import { isJoker, isPinella } from '../../game/french.ts';
import type { TableView } from '../../pinnacola/table.ts';
import type { AnyView } from '../../views.ts';
import { laying, stagedCards, unfinished, UNFINISHED } from '../laying/laying.ts';
import { seatStatus } from '../seat.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'over') return 'partita finita';
  if (table.phase === 'scored') return 'mano finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca, o scegli una carta dagli scarti';
  const staged = stagedCards();
  const owed = table.must.filter(id => !staged.includes(id));
  if (owed.some(isPinella)) return 'gioca la pinella presa, o rimettila sugli scarti per annullare';
  if (owed.length > 0) return owed.some(isJoker) ? 'gioca il jolly preso, o rimettilo sugli scarti per annullare' : 'usa la carta presa, o rimettila sugli scarti';
  if (unfinished()) return UNFINISHED;
  return laying.staged.length > 0 ? 'si calano quando scarti' : 'trascina le carte sul tavolo, poi una sugli scarti';
}
