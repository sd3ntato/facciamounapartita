import type { AnyTable, AnyView } from '../views.ts';
import type { Kind } from '../visiting.ts';

export interface Milestone {
  readonly kind: Kind;
  readonly detail: string;
}

export function company(view: AnyView): string {
  const bots = view.seats.filter(seat => seat.bot).length;
  return `${String(view.seats.length - bots)} persone, ${String(bots)} bot`;
}

export function milestones(before: AnyView | null, after: AnyView, reached: (before: AnyTable, after: AnyTable, view: AnyView) => Milestone[]): Milestone[] {
  const table = after.table;
  if (before === null || table === null || after.you === null) return [];
  return before.table === null ? [{ kind: 'started', detail: company(after) }] : reached(before.table, table, after);
}

export interface Stage {
  readonly phase: string;
  readonly outcome: { readonly winners: readonly number[] } | null;
}

export function closer(view: AnyView, seat: number | null): string {
  if (seat === null) return 'nessuno';
  if (seat === view.you) return 'io';
  return view.seats[seat]?.bot === true ? 'bot' : 'altro';
}

export function reachedByHands(before: Stage, { outcome, phase }: Stage, view: AnyView, detail: string): Milestone[] {
  const found: Milestone[] = [];
  if (before.phase === 'over' && phase !== 'over') found.push({ kind: 'started', detail: company(view) });
  if (before.outcome === null && outcome !== null) found.push({ kind: 'hand', detail });
  if (before.phase !== 'over' && phase === 'over') found.push({ kind: 'over', detail: view.you !== null && outcome?.winners.includes(view.you) === true ? 'vinta' : 'persa' });
  return found;
}
