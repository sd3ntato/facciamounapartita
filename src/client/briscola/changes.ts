import type { Thrown } from '../../briscola/state.ts';
import type { TableView } from '../../briscola/table.ts';
import type { Cue } from '../cue.ts';

export interface Changes {
  readonly thrown: readonly Thrown[];
  readonly taker: number | null;
  readonly drawn: readonly number[];
}

const NOTHING: Changes = { thrown: [], taker: null, drawn: [] };

export function changes(old: TableView | null, now: TableView | null): Changes {
  if (old === null || now === null || old.outcome !== null) return NOTHING;
  const taker = old.phase === 'taken' && now.phase !== 'taken' ? old.taker : null;
  const seats = now.players.length;
  const order = Array.from({ length: seats }, (_, step) => ((taker ?? 0) + step) % seats);
  return {
    thrown: now.trick.filter(({ card }) => !old.trick.some(lying => lying.card === card)),
    taker,
    drawn: taker === null ? [] : order.filter(seat => (now.players[seat]?.cards ?? 0) > (old.players[seat]?.cards ?? 0)),
  };
}

export function dealt(old: TableView | null, now: TableView | null): boolean {
  if (now === null || old?.outcome === null) return false;
  return now.phase === 'play' && now.trick.length === 0 && now.players.every(({ tricks }) => tricks === 0);
}

function ours(table: TableView | null, you: number | null): boolean {
  return table?.phase === 'play' && table.turn === you;
}

export function closing(old: TableView | null, now: TableView | null, you: number | null): Cue[] {
  const found: Cue[] = [];
  if (ours(now, you) && !ours(old, you)) found.push('turn');
  if (old?.outcome === null && now !== null && now.outcome !== null) found.push('end');
  return found;
}
