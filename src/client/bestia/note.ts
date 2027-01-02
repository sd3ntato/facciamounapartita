import { duty } from '../../bestia/play.ts';
import type { Result } from '../../bestia/state.ts';
import type { TableView } from '../../bestia/table.ts';
import type { AnyView } from '../../views.ts';
import { listed } from '../listing.ts';
import { seatName } from '../seat.ts';
import { note as playing } from '../trick/note.ts';

function named(view: AnyView, seats: readonly number[], own: string, other: string, others: string): string {
  if (seats.length === 1) return seats[0] === view.you ? own : `${seatName(view, seats[0] ?? 0)} ${other}`;
  return `${listed(seats.map(seat => seatName(view, seat)))} ${others}`;
}

export function told(view: AnyView, { changes, fallen }: Result, played: boolean): string {
  const winners = changes.flatMap((change, seat) => (change > 0 ? [seat] : []));
  if (winners.length === 0 && fallen.length === 0) return 'non gioca nessuno, il piatto resta';
  if (!played) return `${named(view, winners, 'giochi solo tu, e prendi', 'gioca da solo e prende', '')} il piatto`;
  if (fallen.length === 0) return 'nessuno va in bestia';
  return named(view, fallen, 'vai in bestia', 'va in bestia', 'vanno in bestia');
}

export function ownTurn(table: TableView): string {
  const { phase, hand, trick, trump } = table;
  if (phase === 'speak') return 'giochi o passi?';
  if (phase === 'offer') return 'puoi cambiare le carte e giocare';
  return duty({ hand: hand ?? [], trick, trump })?.replace('devi rispondere', 'rispondi').replace('devi giocare', 'gioca') ?? 'gioca una carta';
}

export function note(view: AnyView, table: TableView): string {
  const { phase, result, gone } = table;
  if (phase === 'settled' && result !== null) return told(view, result, gone.length > 0);
  return phase === 'scored' ? 'giro finito' : playing(view, table, ownTurn(table));
}
