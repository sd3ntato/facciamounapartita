import { laidTurn } from '../../game/laid.ts';
import type { View } from '../../views.ts';
import type { Cue } from '../cue.ts';
import { laidCards, type LaidTable } from './laying.ts';

function playing(table: LaidTable): boolean {
  return laidTurn(table) !== null;
}

function ours(table: LaidTable, you: number | null): boolean {
  return playing(table) && table.turn === you;
}

function discarded(old: LaidTable, now: LaidTable): boolean {
  return old.phase === 'play' && now.discard !== old.discard && (now.turn !== old.turn || !playing(now));
}

export function cues(before: View<LaidTable> | null, after: View<LaidTable>): Cue[] {
  const now = after.table;
  if (before === null || now === null) return [];
  const old = before.table;
  if (old === null) return ours(now, after.you) ? ['turn'] : [];
  const known = new Set(laidCards(old));
  const found: Cue[] = [];
  if (old.phase === 'draw' && now.phase === 'play' && old.turn === now.turn) found.push('draw');
  if (laidCards(now).some(card => !known.has(card))) found.push('meld');
  if (discarded(old, now)) found.push('discard');
  if (ours(now, after.you) && !ours(old, after.you)) found.push('turn');
  if (playing(old) && !playing(now)) found.push('end');
  return found;
}
