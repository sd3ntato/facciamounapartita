import type { TableView } from '../../machiavelli/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { tableOf, viewOf } from '../tables.ts';

export function ownTable(table: AnyTable): TableView {
  return tableOf('machiavelli', table);
}

export function ownView(view: AnyView): View<TableView> {
  return viewOf('machiavelli', view);
}
