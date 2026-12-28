import type { TableView } from '../../fair/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { tableOf } from '../tables.ts';

export const GAME = 'mercante-in-fiera';

export function fairTable(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function fairIn(view: AnyView | null): TableView | null {
  return view === null || view.table === null ? null : fairTable(view.table);
}
