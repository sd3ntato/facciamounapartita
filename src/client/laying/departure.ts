import type { View } from '../../views.ts';
import { laidCards, type LaidTable } from './laying.ts';

export interface Departure {
  readonly seat: number;
  readonly card: number;
  readonly to: 'area' | 'pile';
}

export function departures(before: View<LaidTable> | null, after: View<LaidTable>): Departure[] {
  const old = before?.table ?? null;
  const now = after.table;
  if (old === null || now === null || old.phase !== 'play') return [];
  const seat = old.turn;
  if (seat === after.you) return [];
  const known = new Set(laidCards(old));
  const melded = laidCards(now).filter(card => !known.has(card)).map((card): Departure => ({ seat, card, to: 'area' }));
  const unseen = now.game === 'ramino' && melded.length > 0;
  if (after.seats[seat]?.bot !== true && !unseen) return [];
  const discarded: Departure[] = now.discard === null || now.discard === old.discard ? [] : [{ seat, card: now.discard, to: 'pile' }];
  return [...melded, ...discarded];
}
