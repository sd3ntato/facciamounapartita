import type { Move, Seating } from '../protocol.ts';
import { entry, present, refuse } from './errors.ts';
import { perform, type Room } from './room.ts';
import { claim, join, seatOf } from './seats.ts';

export function sit(draft: Room, seat: number | null, order: Seating, account: string | null): number | null {
  if (seat !== null) {
    refuse(order.type === 'join', 'sei già seduto al tavolo');
    return claim(draft, seat, account);
  }
  if (order.type === 'join') return join(draft, order.name, account);
  const found = seatOf(draft, order.token, account);
  return found === null ? null : claim(draft, found, account);
}

export function apply(draft: Room, seat: number | null, move: Move): void {
  perform(draft, present(seat, 'prima siediti al tavolo'), move);
}

export function secretOf(room: Room, seat: number): string {
  return entry(room.seats, seat, 'seat').token;
}
