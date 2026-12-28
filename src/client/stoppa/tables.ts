import type { TableView } from '../../stoppa/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';

export function stoppaTable(table: AnyTable): TableView {
  if (table.game !== 'stoppa') throw new Error(`nobody bets on a ${table.game} table`);
  return table;
}

export function stoppaIn(view: AnyView | null): TableView | null {
  return view === null || view.table === null ? null : stoppaTable(view.table);
}
