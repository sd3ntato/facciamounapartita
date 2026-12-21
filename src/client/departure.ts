import type { TableView, View } from '../views.ts';

export interface Departure {
  readonly seat: number;
  readonly card: number;
  readonly to: 'melds' | 'pile';
}

function laid(table: TableView): number[] {
  return [...table.melds, ...table.draft].flatMap(group => group.cards);
}

export function departures(before: View | null, after: View): Departure[] {
  const old = before?.table ?? null;
  const now = after.table;
  if (old === null || now === null || old.phase !== 'play') return [];
  const seat = old.turn;
  if (seat === after.you || after.seats[seat]?.bot !== true) return [];
  const known = new Set(laid(old));
  const melded = laid(now).filter(card => !known.has(card)).map((card): Departure => ({ seat, card, to: 'melds' }));
  const discarded: Departure[] = now.discard === null || now.discard === old.discard ? [] : [{ seat, card: now.discard, to: 'pile' }];
  return [...melded, ...discarded];
}
