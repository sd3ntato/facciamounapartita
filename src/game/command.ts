import type { Move, Seating } from '../protocol.ts';
import { present, refuse } from './errors.ts';
import { perform, type Room } from './room.ts';
import { claim, join, seatOf } from './seats.ts';

export function sit(draft: Room, seat: number | null, order: Seating, account: string | null): number | null {
  if (seat !== null) {
    refuse(order.type === 'join', 'sei già seduto al tavolo');
    return claim(draft, seat, account);
  }
  return order.type === 'join' ? join(draft, order.name, account) : seatOf(draft, order.token, account);
}

export function apply(draft: Room, seat: number | null, move: Move): void {
  perform(draft, present(seat, 'prima siediti al tavolo'), move);
}

export function secretOf(room: Room, seat: number): string {
  const found = room.seats[seat];
  if (found === undefined) throw new Error(`seat ${String(seat)} does not exist`);
  return found.token;
}
