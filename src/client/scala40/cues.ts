import type { TableView } from '../../scala40/table.ts';
import type { View } from '../../views.ts';
import type { Cue } from '../cue.ts';
import { arrival } from './arrival.ts';

function laid(table: TableView): number[] {
  return [...table.melds, ...table.draft].flatMap(group => group.cards);
}

function playing(table: TableView): boolean {
  return table.phase === 'draw' || table.phase === 'play';
}

function ours(table: TableView, you: number | null): boolean {
  return playing(table) && table.turn === you;
}

function discarded(old: TableView, now: TableView): boolean {
  return old.phase === 'play' && now.discard !== old.discard && (now.turn !== old.turn || !playing(now));
}

export function cues(before: View<TableView> | null, after: View<TableView>): Cue[] {
  const now = after.table;
  if (before === null || now === null) return [];
  const old = before.table;
  if (old === null) return ours(now, after.you) ? ['turn'] : [];
  const known = new Set(laid(old));
  const found: Cue[] = [];
  if (arrival(old, now) !== null) found.push('draw');
  if (laid(now).some(card => !known.has(card))) found.push('meld');
  if (discarded(old, now)) found.push('discard');
  if (ours(now, after.you) && !ours(old, after.you)) found.push('turn');
  if (playing(old) && !playing(now)) found.push('end');
  return found;
}
