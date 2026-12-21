import { refuse } from './errors.ts';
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
  const held = room.seats[seat];
  if (held === undefined) throw new Error(`seat ${String(seat)} does not exist`);
  if (account === null) return seat;
  refuse(room.seats.some((other, index) => index !== seat && other.account === account), 'il tuo account è già seduto a questo tavolo');
  room.seats[seat] = { ...held, account };
  return seat;
}

export function stand(room: Room, seat: number): boolean {
  if (room.game !== null) return false;
  room.seats.splice(seat, 1);
  return true;
}
