import { entry, present, refuse } from './errors.ts';
import { automatic, MAX_SEATS, type Room } from './room.ts';
import { admit, welcoming } from './seats.ts';

export function freeName(room: Room, wanted: string): string {
  const taken = new Set(room.seats.map(seat => seat.name.toLowerCase()));
  const names = [wanted, ...Array.from({ length: MAX_SEATS }, (_, index) => `${wanted} ${String(index + 2)}`)];
  return present(names.find(name => !taken.has(name.toLowerCase())), 'il tavolo è pieno');
}

export function addBot(room: Room): void {
  welcoming(room);
  admit(room, freeName(room, 'Bot'), null, true);
}

export function dismissBot(room: Room, name: string): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  room.seats = room.seats.filter(seat => !seat.bot || seat.name !== name);
}

export function botTurn(room: Room): number | null {
  const game = room.game;
  if (game === null || (game.phase !== 'draw' && game.phase !== 'play')) return null;
  return automatic(entry(room.seats, game.turn, 'seat')) ? game.turn : null;
}

export function endWithoutPeople(room: Room): void {
  const game = room.game;
  if (game?.phase !== 'scored') return;
  if (room.seats.every((held, seat) => automatic(held) || entry(game.players, seat, 'player').out)) game.phase = 'over';
}
