import type { TableView } from '../../peppa/table.ts';
import { GIVEN } from '../../peppa/moves.ts';
import { mustFollow } from '../../peppa/play.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { note as played } from '../trick/note.ts';
import { towards } from './tables.ts';

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, hand, trick } = table;
  if (phase === 'give') return turn === view.you ? `scegli ${String(GIVEN)} carte da passare ${towards(table)}` : `${seatStatus(view, turn)} sceglie cosa passare`;
  return played(view, table, mustFollow(hand ?? [], trick)?.replace('devi rispondere', 'rispondi') ?? 'gioca una carta');
}
