import { figure } from '../../fair/figures.ts';
import type { AnyView } from '../../views.ts';
import { seatName } from '../seat.ts';

const ORDINALS = ['4°', '3°', '2°', '1°'] as const;

export function prizeName(at: number): string {
  const ordinal = ORDINALS[at];
  if (ordinal === undefined) throw new Error(`there is no prize ${String(at)}`);
  return `${ordinal} premio`;
}

export function figureName(id: number): string {
  return figure(id).name;
}

export function toSeat(view: AnyView, seat: number): string {
  if (seat === view.you) return 'a te';
  const name = seatName(view, seat);
  return `${/^a/iu.test(name) ? 'ad' : 'a'} ${name}`;
}
