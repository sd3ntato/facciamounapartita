import { topOf } from '../../game/betting.ts';
import { laidOf, type TableView } from '../../pokerato/table.ts';
import type { AnyView } from '../../views.ts';
import { note as raminoNote } from '../scala40/note.ts';
import { seatStatus } from '../seat.ts';

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, players } = table;
  if (phase !== 'bet') return raminoNote(view, laidOf(table));
  if (turn !== view.you) return `tocca a ${seatStatus(view, turn)}`;
  return topOf(players) === 0 ? 'tocca a te: punti o passi?' : 'tocca a te: vedi, rilanci o lasci?';
}
