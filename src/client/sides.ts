import type { AnyView } from '../views.ts';
import { listed } from './listing.ts';
import { seatName } from './seat.ts';

export function namesOf(view: AnyView, seats: readonly number[]): string {
  return listed(seats.map(seat => seatName(view, seat)));
}

export function victory(view: AnyView, winners: readonly number[]): string {
  if (winners.length === 0) return 'pari';
  return `${winners.length === 1 ? 'ha' : 'hanno'} vinto ${namesOf(view, winners)}`;
}
