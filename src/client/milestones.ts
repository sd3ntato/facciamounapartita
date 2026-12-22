import type { View } from '../views.ts';
import type { Kind } from '../visiting.ts';

export interface Milestone {
  readonly kind: Kind;
  readonly detail: string;
}

function company(view: View): string {
  const bots = view.seats.filter(seat => seat.bot).length;
  return `${String(view.seats.length - bots)} persone, ${String(bots)} bot`;
}

function closer(view: View, seat: number | null): string {
  if (seat === null) return 'nessuno';
  if (seat === view.you) return 'io';
  return view.seats[seat]?.bot === true ? 'bot' : 'altro';
}

export function milestones(before: View | null, after: View): Milestone[] {
  const table = after.table;
  if (before === null || table === null || after.you === null) return [];
  const held = before.table;
  if (held === null) return [{ kind: 'started', detail: company(after) }];
  const reached: Milestone[] = [];
  if (held.outcome === null && table.outcome !== null) reached.push({ kind: 'hand', detail: closer(after, table.outcome.closer) });
  if (held.phase !== 'over' && table.phase === 'over') reached.push({ kind: 'over', detail: table.winner === after.you ? 'vinta' : 'persa' });
  return reached;
}
