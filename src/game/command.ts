import type { Command } from '../protocol.ts';
import { present, refuse } from './errors.ts';
import { join, perform, type Room } from './room.ts';

export function apply(draft: Room, seat: number | null, order: Command): number | null {
  if (order.type === 'join') {
    refuse(seat !== null, 'sei già seduto al tavolo');
    return join(draft, order.name, order.token);
  }
  perform(draft, present(seat, 'prima siediti al tavolo'), order);
  return null;
}

export function secretOf(room: Room, seat: number): string {
  const found = room.seats[seat];
  if (found === undefined) throw new Error(`seat ${String(seat)} does not exist`);
  return found.token;
}
