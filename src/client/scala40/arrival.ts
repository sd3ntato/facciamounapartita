import type { TableView } from '../../scala40/table.ts';

export interface Arrival {
  readonly seat: number;
  readonly from: 'stock' | 'pile';
  readonly card: number | null;
}

export function arrival(before: TableView | null, after: TableView | null): Arrival | null {
  if (before === null || after === null) return null;
  if (before.phase !== 'draw' || after.phase !== 'play' || before.turn !== after.turn) return null;
  const card = after.hand?.find(id => before.hand?.includes(id) === false) ?? null;
  return { seat: after.turn, from: after.taken === null ? 'stock' : 'pile', card };
}
