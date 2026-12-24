import type { Ranking } from '../ranking.ts';
import type { AnyTable, AnyView } from '../views.ts';
import type { Drawn } from './drawn.ts';
import type { Order } from './ordering.ts';

export interface Notice {
  readonly text: string;
  readonly lasting: boolean;
}

export interface Store {
  view: AnyView | null;
  lifted: number | null;
  drawn: Drawn | null;
  order: Order;
  arranged: number[] | null;
  notice: Notice | null;
  ranking: Ranking | null;
}

export const store: Store = { view: null, lifted: null, drawn: null, order: 'suit', arranged: null, notice: null, ranking: null };

const painters: (() => void)[] = [];

export function onChange(paint: () => void): void {
  painters.push(paint);
}

export function changed(): void {
  for (const paint of painters) paint();
}

export function shownTable(): AnyTable | null {
  return store.view?.table ?? null;
}

export function mine(): boolean {
  const table = shownTable();
  return table !== null && table.turn === store.view?.you;
}
