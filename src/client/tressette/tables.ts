import type { TableView } from '../../tressette/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';

export function tressetteTable(table: AnyTable): TableView {
  if (!('calls' in table)) throw new Error(`no suit is owed on a ${table.game} table`);
  return table;
}

export function tressetteIn(view: AnyView | null): TableView | null {
  return view === null || view.table === null ? null : tressetteTable(view.table);
}
