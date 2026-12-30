import type { TableView } from '../../scala40/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { laidOf } from '../../pokerato/table.ts';
import { shownTable } from '../store.ts';

export function ownTable(table: AnyTable): TableView {
  if (table.game === 'ramino-pokerato') return laidOf(table);
  if (!('beneath' in table)) throw new Error(`a ${table.game} table has no discard pile to draw from`);
  return table;
}

export function ownView(view: AnyView): View<TableView> {
  return { ...view, table: view.table === null ? null : ownTable(view.table) };
}

export function current(): TableView | null {
  const table = shownTable();
  return table === null ? null : ownTable(table);
}

export function holdingTaken(table: TableView): boolean {
  return table.taken !== null && table.hand?.includes(table.taken) === true;
}

export function owing({ taken }: TableView): number[] {
  return taken === null ? [] : [taken];
}
