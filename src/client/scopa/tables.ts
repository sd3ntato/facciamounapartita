import type { TableView } from '../../scopa/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';

export function scopaTable(table: AnyTable): TableView {
  if (!('lying' in table)) throw new Error(`nothing lies on a ${table.game} table`);
  return table;
}

export function scopaIn(view: AnyView | null): TableView | null {
  return view === null || view.table === null ? null : scopaTable(view.table);
}
