import type { Place } from '../game/state.ts';
import type { TableView, View } from '../views.ts';
import type { Drawn } from './drawn.ts';

export type Order = 'suit' | 'rank';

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

export interface Notice {
  readonly text: string;
  readonly lasting: boolean;
}

export interface Store {
  view: View | null;
  staged: Staged[];
  keys: number;
  sliding: Sliding | null;
  lifted: number | null;
  drawn: Drawn | null;
  order: Order;
  arranged: number[] | null;
  notice: Notice | null;
}

export const store: Store = { view: null, staged: [], keys: 0, sliding: null, lifted: null, drawn: null, order: 'suit', arranged: null, notice: null };

const painters: (() => void)[] = [];

export function onChange(paint: () => void): void {
  painters.push(paint);
}

export function changed(): void {
  for (const paint of painters) paint();
}

export function stagedCards(): number[] {
  return store.staged.flatMap(group => group.cards);
}

export function mine(): boolean {
  const table = store.view?.table;
  return table !== null && table !== undefined && table.turn === store.view?.you;
}

export function holdingTaken(table: TableView): boolean {
  return table.taken !== null && table.hand?.includes(table.taken) === true;
}
