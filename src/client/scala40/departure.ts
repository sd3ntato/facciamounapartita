import type { TableView } from '../../scala40/table.ts';
import type { View } from '../../views.ts';

export interface Departure {
  readonly seat: number;
  readonly card: number;
  readonly to: 'area' | 'pile';
}

function laid(table: TableView): number[] {
  return [...table.melds, ...table.draft].flatMap(group => group.cards);
}

export function departures(before: View<TableView> | null, after: View<TableView>): Departure[] {
  const old = before?.table ?? null;
  const now = after.table;
  if (old === null || now === null || old.phase !== 'play') return [];
  const seat = old.turn;
  if (seat === after.you || after.seats[seat]?.bot !== true) return [];
  const known = new Set(laid(old));
  const melded = laid(now).filter(card => !known.has(card)).map((card): Departure => ({ seat, card, to: 'area' }));
  const discarded: Departure[] = now.discard === null || now.discard === old.discard ? [] : [{ seat, card: now.discard, to: 'pile' }];
  return [...melded, ...discarded];
}
