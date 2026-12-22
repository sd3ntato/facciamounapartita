import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { tableOf, viewOf } from '../tables.ts';

export function ownTable(table: AnyTable): TableView {
  return tableOf('burraco', table);
}

export function ownView(view: AnyView): View<TableView> {
  return viewOf('burraco', view);
}

export function ownSide(you: number | null): number {
  return sideOf(you ?? 0);
}
