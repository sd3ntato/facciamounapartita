import type { TableView } from '../../scala40/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { shownTable } from '../store.ts';
import { tableOf, viewOf } from '../tables.ts';

export function ownTable(table: AnyTable): TableView {
  return tableOf('scala40', table);
}

export function ownView(view: AnyView): View<TableView> {
  return viewOf('scala40', view);
}

export function current(): TableView | null {
  const table = shownTable();
  return table === null ? null : ownTable(table);
}

export function holdingTaken(table: TableView): boolean {
  return table.taken !== null && table.hand?.includes(table.taken) === true;
}
