import { entry, refuse } from './errors.ts';
import { token } from './random.ts';
import { MAX_SEATS, type Room } from './room.ts';

export function seatOf(room: Room, secret: string | null, account: string | null): number | null {
  const found = room.seats.findIndex(seat => (secret !== null && seat.token === secret) || (account !== null && seat.account === account));
  return found < 0 ? null : found;
}

export function join(room: Room, name: string, account: string | null): number {
  const returning = seatOf(room, null, account);
  if (returning !== null) return returning;
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length >= MAX_SEATS, 'il tavolo è pieno');
  refuse(room.seats.some(seat => seat.name.toLowerCase() === name.toLowerCase()), 'quel nome è già al tavolo');
  room.seats.push({ name, token: token(), account });
  return room.seats.length - 1;
}

export function claim(room: Room, seat: number, account: string | null): number {
  const held = entry(room.seats, seat, 'seat');
  if (account === null) return seat;
  refuse(room.seats.some((other, index) => index !== seat && other.account === account), 'il tuo account è già seduto a questo tavolo');
  room.seats[seat] = { ...held, account };
  return seat;
}

export function vacate(room: Room, held: (seat: number) => boolean): void {
  if (room.game !== null) return;
  for (let seat = room.seats.length - 1; seat >= 0; seat -= 1) if (!held(seat)) room.seats.splice(seat, 1);
}
