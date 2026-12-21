import { present, refuse } from './errors.ts';
import { token } from './random.ts';
import { MAX_SEATS, type Room } from './room.ts';

function freeName(room: Room): string {
  const taken = new Set(room.seats.map(seat => seat.name.toLowerCase()));
  const names = ['Bot', ...Array.from({ length: MAX_SEATS }, (_, index) => `Bot ${String(index + 2)}`)];
  return present(names.find(name => !taken.has(name.toLowerCase())), 'il tavolo è pieno');
}

export function addBot(room: Room): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length >= MAX_SEATS, 'il tavolo è pieno');
  room.seats.push({ name: freeName(room), token: token(), account: null, bot: true });
}

export function dismissBot(room: Room, seat: number): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats[seat]?.bot !== true, 'lì non c’è un bot');
  room.seats.splice(seat, 1);
}

export function botTurn(room: Room): number | null {
  const game = room.game;
  if (game === null || (game.phase !== 'draw' && game.phase !== 'play')) return null;
  return room.seats[game.turn]?.bot === true ? game.turn : null;
}
