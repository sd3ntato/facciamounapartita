import type { TableView } from '../../canasta/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { tableOf, viewOf } from '../tables.ts';

export function ownTable(table: AnyTable): TableView {
  return tableOf('canasta', table);
}

export function ownView(view: AnyView): View<TableView> {
  return viewOf('canasta', view);
}
