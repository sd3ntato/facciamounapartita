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
