import type { Move, Seating } from '../protocol.ts';
import { addBot, dismissBot, endWithoutPeople } from './bots.ts';
import { entry, present, refuse } from './errors.ts';
import { perform, type Room } from './room.ts';
import { claim, join, resume } from './seats.ts';

export function sit(draft: Room, seat: number | null, order: Seating, account: string | null): number | null {
  if (seat !== null) {
    refuse(order.type === 'join', 'sei già seduto al tavolo');
    return claim(draft, seat, account);
  }
  if (order.type === 'join') return join(draft, order.name, account);
  return resume(draft, order.token, account);
}

export function apply(draft: Room, seat: number | null, move: Move): void {
  const mover = present(seat, 'prima siediti al tavolo');
  if (move.type === 'bot') addBot(draft);
  else if (move.type === 'dismiss') dismissBot(draft, move.name);
  else {
    perform(draft, mover, move);
    endWithoutPeople(draft);
  }
}

export function secretOf(room: Room, seat: number): string {
  return entry(room.seats, seat, 'seat').token;
}
