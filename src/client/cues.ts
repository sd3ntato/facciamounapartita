import type { TableView, View } from '../views.ts';
import { arrival } from './arrival.ts';

export type Cue = 'draw' | 'discard' | 'meld' | 'turn' | 'end';

function laid(table: TableView): number {
  return table.melds.reduce((total, meld) => total + meld.cards.length, 0);
}

function playing(table: TableView): boolean {
  return table.phase === 'draw' || table.phase === 'play';
}

function waiting(table: TableView, you: number | null): boolean {
  return table.phase === 'draw' && table.turn === you;
}

export function cues(before: View | null, after: View): Cue[] {
  const now = after.table;
  if (before === null || now === null) return [];
  const old = before.table;
  if (old === null) return waiting(now, after.you) ? ['turn'] : [];
  const found: Cue[] = [];
  if (arrival(old, now) !== null) found.push('draw');
  if (laid(now) > laid(old)) found.push('meld');
  if (old.phase === 'play' && now.discard !== old.discard) found.push('discard');
  if (waiting(now, after.you) && !waiting(old, after.you)) found.push('turn');
  if (playing(old) && !playing(now)) found.push('end');
  return found;
}
