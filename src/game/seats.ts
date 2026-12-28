import { entry, refuse } from './errors.ts';
import type { Level } from './level.ts';
import { PAIRED } from './pairing.ts';
import { token } from './random.ts';
import type { Held, Room, Size } from './room.ts';

function holderOf(room: Room<unknown>, account: string | null): number {
  return room.seats.findIndex(seat => account !== null && seat.account === account);
}

function elsewhere(room: Room<unknown>, seat: number, account: string): boolean {
  return room.seats.some((other, index) => index !== seat && other.account === account);
}

export function admit(room: Room<unknown>, name: string, account: string | null, level: Level | null): void {
  room.seats.push({ name, token: token(), account, profile: null, bot: level !== null, level, covered: false });
}

export function welcoming(room: Room<unknown>): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length >= room.size, 'il tavolo è pieno');
}

export function fitting(allowed: readonly number[], seats: number): void {
  const least = Math.min(...allowed);
  refuse(seats < least, `servono almeno ${String(least)} giocatori`);
  refuse(!allowed.includes(seats), `si gioca in ${allowed.join(' o in ')}: aspettate gli altri o aggiungete un bot`);
}

export function resize(room: Room<unknown>, size: Size, allowed: readonly number[]): void {
  fitting(allowed, size);
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length > size, 'al tavolo siete già di più');
  room.size = size;
}

export function pace(room: Room<unknown>, quick: boolean): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  room.quick = quick;
}

export function partner(room: Room<unknown>, seat: number, name: string): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length < PAIRED, 'le coppie si fanno in quattro');
  const facing = (seat + PAIRED / 2) % PAIRED;
  const wanted = room.seats.findIndex(other => other.name === name);
  refuse(wanted < 0 || wanted === seat, 'quel giocatore non è al tavolo');
  const moved = entry(room.seats, facing, 'seat');
  room.seats[facing] = entry(room.seats, wanted, 'seat');
  room.seats[wanted] = moved;
}

export function join(room: Room<unknown>, name: string, account: string | null, held: Held): number {
  const returning = holderOf(room, account);
  if (returning >= 0) return returning;
  const namesake = room.seats.findIndex(seat => seat.name.toLowerCase() === name.toLowerCase());
  const seat = room.seats[namesake];
  if (room.game === null && seat?.bot === false && seat.account === null && !held(namesake)) {
    room.seats[namesake] = { ...seat, token: token(), account };
    return namesake;
  }
  welcoming(room);
  refuse(namesake >= 0, 'quel nome è già al tavolo');
  admit(room, name, account, null);
  return room.seats.length - 1;
}

export function claim(room: Room<unknown>, seat: number, account: string | null): number {
  const held = entry(room.seats, seat, 'seat');
  if (account === null || (room.game !== null && held.account !== null)) return seat;
  refuse(elsewhere(room, seat, account), 'il tuo account è già seduto a questo tavolo');
  room.seats[seat] = { ...held, account };
  return seat;
}

export function resume(room: Room<unknown>, secret: string | null, account: string | null): number | null {
  const kept = room.seats.findIndex(seat => secret !== null && seat.token === secret);
  if (kept >= 0) return account === null || elsewhere(room, kept, account) ? kept : claim(room, kept, account);
  const returning = holderOf(room, account);
  return returning < 0 ? null : returning;
}

export function vacate(room: Room<unknown>, held: Held): void {
  if (room.game !== null) return;
  room.seats = room.seats.filter((seat, index) => seat.bot || held(index));
  if (room.seats.every(seat => seat.bot)) room.seats = [];
}

export function unseat(room: Room<unknown>, seat: number): void {
  vacate(room, index => index !== seat);
}
