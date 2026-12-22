import type { Place } from '../../geometry.ts';
import type { TableView } from '../../scala40/table.ts';
import type { AnyTable, AnyView, View } from '../../views.ts';
import { shownTable } from '../store.ts';

export interface Staged {
  readonly key: number;
  readonly cards: number[];
  at: Place;
}

export interface Sliding {
  readonly key: string;
  readonly at: Place;
  readonly held: boolean;
}

export interface Laying {
  staged: Staged[];
  keys: number;
  sliding: Sliding | null;
}

export const laying: Laying = { staged: [], keys: 0, sliding: null };

export function ownTable(table: AnyTable): TableView {
  if (table.game !== 'scala40') throw new Error(`a ${table.game} table is not a scala40 one`);
  return table;
}

export function ownView(view: AnyView): View<TableView> {
  return { ...view, table: view.table === null ? null : ownTable(view.table) };
}

export function current(): TableView | null {
  const table = shownTable();
  return table === null ? null : ownTable(table);
}

export function stagedCards(): number[] {
  return laying.staged.flatMap(group => group.cards);
}

export function holdingTaken(table: TableView): boolean {
  return table.taken !== null && table.hand?.includes(table.taken) === true;
}
