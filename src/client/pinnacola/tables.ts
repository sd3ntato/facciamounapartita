import type { TableView } from '../../pinnacola/table.ts';
import type { Variant } from '../../pinnacola/variant.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { tableOf, viewOf } from '../tables.ts';

export function ownTable({ name }: Variant, table: AnyTable): TableView {
  return tableOf(name, table);
}

export function ownView({ name }: Variant, view: AnyView): View<TableView> {
  return viewOf(name, view);
}
