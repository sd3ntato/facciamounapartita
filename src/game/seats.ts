import { entry, refuse } from './errors.ts';
import { token } from './random.ts';
import { MAX_SEATS, type Room } from './room.ts';

function holderOf(room: Room, account: string | null): number {
  return room.seats.findIndex(seat => account !== null && seat.account === account);
}

function elsewhere(room: Room, seat: number, account: string): boolean {
  return room.seats.some((other, index) => index !== seat && other.account === account);
}

export function join(room: Room, name: string, account: string | null): number {
  const returning = holderOf(room, account);
  if (returning >= 0) return returning;
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length >= MAX_SEATS, 'il tavolo è pieno');
  refuse(room.seats.some(seat => seat.name.toLowerCase() === name.toLowerCase()), 'quel nome è già al tavolo');
  room.seats.push({ name, token: token(), account, bot: false });
  return room.seats.length - 1;
}

export function claim(room: Room, seat: number, account: string | null): number {
  const held = entry(room.seats, seat, 'seat');
  if (account === null) return seat;
  refuse(elsewhere(room, seat, account), 'il tuo account è già seduto a questo tavolo');
  room.seats[seat] = { ...held, account };
  return seat;
}

export function resume(room: Room, secret: string | null, account: string | null): number | null {
  const kept = room.seats.findIndex(seat => secret !== null && seat.token === secret);
  if (kept >= 0) return account === null || elsewhere(room, kept, account) ? kept : claim(room, kept, account);
  const returning = holderOf(room, account);
  return returning < 0 ? null : returning;
}

export function vacate(room: Room, held: (seat: number) => boolean): void {
  if (room.game !== null) return;
  room.seats = room.seats.filter((seat, index) => seat.bot || held(index));
  if (room.seats.every(seat => seat.bot)) room.seats = [];
}
