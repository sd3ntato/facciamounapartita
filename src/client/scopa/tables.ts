import type { TableView } from '../../scopa/table.ts';
import type { AnyTable } from '../../views.ts';

export function scopaTable(table: AnyTable): TableView {
  if (!('matta' in table)) throw new Error(`there are no sweeps on a ${table.game} table`);
  return table;
}
