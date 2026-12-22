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

function result(winners: readonly number[], you: number | null): string {
  if (winners.length === 0) return 'pari';
  return you !== null && winners.includes(you) ? 'vinta' : 'persa';
}

export function reachedGame(before: Stage, { outcome, phase }: Stage, view: AnyView): Milestone[] {
  if (before.phase === 'over' && phase !== 'over') return [{ kind: 'started', detail: company(view) }];
  return before.phase !== 'over' && phase === 'over' ? [{ kind: 'over', detail: result(outcome?.winners ?? [], view.you) }] : [];
}

export function reachedByHands(before: Stage, after: Stage, view: AnyView, detail: string): Milestone[] {
  const ended: Milestone[] = before.outcome === null && after.outcome !== null ? [{ kind: 'hand', detail }] : [];
  return [...ended, ...reachedGame(before, after, view)];
}
