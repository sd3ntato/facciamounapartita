import type { TableView, View } from '../protocol.ts';

export type Order = 'suit' | 'rank';

export interface Store {
  view: View | null;
  selected: Set<number>;
  staged: number[][];
  order: Order;
  notice: string | null;
}

export const store: Store = { view: null, selected: new Set(), staged: [], order: 'suit', notice: null };

const painters: (() => void)[] = [];

export function onChange(paint: () => void): void {
  painters.push(paint);
}

export function changed(): void {
  for (const paint of painters) paint();
}

export function receive(view: View): void {
  const hand = new Set(view.table?.hand ?? []);
  store.view = view;
  store.notice = null;
  store.selected = new Set([...store.selected].filter(id => hand.has(id)));
  store.staged = store.staged.filter(group => group.every(id => hand.has(id)));
  changed();
}

export function mine(): boolean {
  const table = store.view?.table;
  return table !== null && table !== undefined && table.turn === store.view?.you;
}

export function holdingTaken(table: TableView): boolean {
  return table.taken !== null && table.hand?.includes(table.taken) === true;
}
