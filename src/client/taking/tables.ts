import type { AnyTable, AnyView } from '../../views.ts';

export type TakingTable = Extract<AnyTable, { readonly lying: readonly number[] }>;

export function takingTable(table: AnyTable): TakingTable {
  if (!('lying' in table)) throw new Error(`nothing lies on a ${table.game} table`);
  return table;
}

export function takingIn(view: AnyView | null): TakingTable | null {
  return view === null || view.table === null ? null : takingTable(view.table);
}
